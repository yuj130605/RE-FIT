import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router";
import { Upload, X, Check, ChevronLeft } from "lucide-react";

interface LocationState {
    itemId?: string;
}

export default function EditRegisteringItem() {
    const navigate = useNavigate();
    const location = useLocation();
    const state = location.state as LocationState;

    // TODO: Redux에서 itemId로 실제 아이템 데이터 가져오기
    // 지금은 mock 데이터 사용
    const mockItem = {
        id: state?.itemId || "item_1",
        name: "울 코트",
        purchasePrice: "150000",
        purchaseDate: "2024-01-15",
        salePrice: "120000",
        description: "겨울에 입기 좋은 따뜻한 코트입니다.",
        image: "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?w=400",
        additionalImages: [],
        thumbnailIndex: 0,
    };

    const [name, setName] = useState(mockItem.name || "");
    const [purchasePrice, setPurchasePrice] = useState(
        mockItem.purchasePrice ? parseInt(mockItem.purchasePrice).toLocaleString() : ""
    );
    const [purchaseDate, setPurchaseDate] = useState(mockItem.purchaseDate || "");
    const [salePrice, setSalePrice] = useState(
        mockItem.salePrice ? parseInt(mockItem.salePrice).toLocaleString() : ""
    );
    const [description, setDescription] = useState(mockItem.description || "");
    const [images, setImages] = useState<any[]>([]);
    const [thumbnailIndex, setThumbnailIndex] = useState(mockItem.thumbnailIndex || 0);

    useEffect(() => {
        // 모든 이미지 배열 생성 (메인 이미지 + 추가 이미지)
        const allImages = [
            mockItem.image,
            ...(mockItem.additionalImages || []),
        ];
        setImages(allImages);
    }, []);

    const handlePriceChange = (value: string, setter: (val: string) => void) => {
        const numValue = value.replace(/[^0-9]/g, '');
        if (numValue === '') {
            setter('');
            return;
        }
        setter(parseInt(numValue).toLocaleString());
    };

    const handleAddImages = (event: React.ChangeEvent<HTMLInputElement>) => {
        const files = event.target.files;
        if (files && files.length > 0) {
            const newImages = Array.from(files);
            setImages([...images, ...newImages]);
        }
    };

    const handleRemoveImage = (index: number) => {
        if (images.length <= 1) {
            alert("최소 1장의 이미지는 필요합니다.");
            return;
        }

        const newImages = images.filter((_, i) => i !== index);
        setImages(newImages);

        // 썸네일이 삭제된 이미지였다면 첫 번째 이미지로 변경
        if (thumbnailIndex === index) {
            setThumbnailIndex(0);
        } else if (thumbnailIndex > index) {
            setThumbnailIndex(thumbnailIndex - 1);
        }
    };

    const getImageUrl = (img: any) => {
        if (typeof img === 'string') return img;
        if (img instanceof File) return URL.createObjectURL(img);
        return '';
    };

    const handleSave = () => {
        if (images.length === 0) {
            alert("최소 1장의 이미지는 필요합니다.");
            return;
        }

        const updates = {
            name: name.trim() || undefined,
            purchasePrice: purchasePrice ? purchasePrice.replace(/,/g, '') : undefined,
            purchaseDate: purchaseDate || undefined,
            salePrice: salePrice ? salePrice.replace(/,/g, '') : undefined,
            description: description.trim() || undefined,
            image: images[0], // 첫 번째 이미지
            additionalImages: images.slice(1), // 나머지 이미지들
            thumbnailIndex,
        };

        // TODO: Redux action으로 업데이트 처리
        console.log("아이템 업데이트:", mockItem.id, updates);

        navigate("/registering-items-list");
    };

    return (
        <div className="min-h-screen bg-white max-w-md mx-auto">
            {/* Header */}
            <div className="fixed top-0 left-0 right-0 bg-white z-50 max-w-md mx-auto border-b border-gray-100">
                <div className="flex items-center justify-between px-4 h-[56px]">
                    <button
                        onClick={() => navigate("/registering-items-list")}
                        className="w-10 h-10 flex items-center justify-center hover:bg-gray-50 rounded-full transition-colors"
                    >
                        <ChevronLeft className="w-6 h-6" />
                    </button>
                    <h1 className="text-base font-semibold">상품 수정</h1>
                    <div className="w-10" />
                </div>
            </div>

            <div className="pt-[60px] pb-24 px-6">
                <div className="space-y-6">
                    {/* Images Section */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            사진 (최소 1장) <span className="text-red-500">*</span>
                        </label>

                        {/* Image Grid */}
                        <div className="grid grid-cols-3 gap-3 mb-3">
                            {images.map((img, index) => (
                                <div key={index} className="relative aspect-square rounded-xl overflow-hidden border-2 border-gray-200">
                                    <img
                                        src={getImageUrl(img)}
                                        alt={`이미지 ${index + 1}`}
                                        className="w-full h-full object-cover"
                                    />

                                    {/* Thumbnail Badge */}
                                    {thumbnailIndex === index && (
                                        <div className="absolute top-1 left-1 bg-[#54738C] text-white px-2 py-0.5 rounded text-xs font-bold flex items-center gap-1">
                                            <Check className="w-3 h-3" />
                                            썸네일
                                        </div>
                                    )}

                                    {/* Remove Button */}
                                    <button
                                        onClick={() => handleRemoveImage(index)}
                                        className="absolute top-1 right-1 w-6 h-6 bg-black/50 rounded-full flex items-center justify-center hover:bg-black/70 transition-colors"
                                    >
                                        <X className="w-4 h-4 text-white" />
                                    </button>

                                    {/* Set as Thumbnail Button */}
                                    {thumbnailIndex !== index && (
                                        <button
                                            onClick={() => setThumbnailIndex(index)}
                                            className="absolute bottom-1 left-1 right-1 bg-black/50 text-white text-xs py-1 rounded hover:bg-black/70 transition-colors"
                                        >
                                            썸네일 지정
                                        </button>
                                    )}
                                </div>
                            ))}

                            {/* Add Image Button */}
                            <label className="aspect-square border-2 border-dashed border-gray-300 rounded-xl hover:border-[#54738C] transition-colors cursor-pointer flex flex-col items-center justify-center text-gray-400">
                                <Upload className="w-8 h-8 mb-1" />
                                <span className="text-xs">추가</span>
                                <input
                                    type="file"
                                    multiple
                                    accept="image/*"
                                    onChange={handleAddImages}
                                    className="hidden"
                                />
                            </label>
                        </div>

                        <p className="text-xs text-gray-500">
                            썸네일로 지정된 이미지가 대표 이미지로 표시됩니다.
                        </p>
                    </div>

                    {/* Name */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            상품명 (선택)
                        </label>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="예: 오버핏 후드"
                            className="w-full px-4 py-4 border-2 border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#54738C] focus:border-transparent text-base"
                        />
                    </div>

                    {/* Purchase Price */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            구매 가격 (선택)
                        </label>
                        <div className="relative">
                            <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-500">₩</span>
                            <input
                                type="text"
                                value={purchasePrice}
                                onChange={(e) => handlePriceChange(e.target.value, setPurchasePrice)}
                                placeholder="예: 89,000"
                                className="w-full pl-10 pr-4 py-4 border-2 border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#54738C] focus:border-transparent text-base"
                            />
                        </div>
                    </div>

                    {/* Purchase Date */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            구매 일시 (선택)
                        </label>
                        <input
                            type="date"
                            value={purchaseDate}
                            onChange={(e) => setPurchaseDate(e.target.value)}
                            className="w-full px-4 py-4 border-2 border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#54738C] focus:border-transparent text-base"
                        />
                    </div>

                    {/* Sale Price */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            판매 희망 가격 (선택)
                        </label>
                        <div className="relative">
                            <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-500">₩</span>
                            <input
                                type="text"
                                value={salePrice}
                                onChange={(e) => handlePriceChange(e.target.value, setSalePrice)}
                                placeholder="예: 45,000"
                                className="w-full pl-10 pr-4 py-4 border-2 border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#54738C] focus:border-transparent text-base"
                            />
                        </div>
                        <p className="text-xs text-gray-500 mt-2">
                            판매 희망 가격을 입력하지 않으면 채팅으로 가격 협의가 가능합니다.
                        </p>
                    </div>

                    {/* Description */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            상품 설명 (선택)
                        </label>
                        <textarea
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="상품의 상태, 특징 등을 자유롭게 작성해주세요."
                            rows={6}
                            className="w-full px-4 py-4 border-2 border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#54738C] focus:border-transparent resize-none text-base"
                        />
                        <div className="flex items-center justify-between mt-2">
                            <p className="text-xs text-gray-500">
                                구매자가 궁금해하는 정보를 적어주세요.
                            </p>
                            <span className="text-xs text-gray-400">
                                {description.length}자
                            </span>
                        </div>
                    </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-3 mt-8">
                    <button
                        onClick={() => navigate("/registering-items-list")}
                        className="flex-1 py-4 border-2 border-gray-300 text-gray-700 rounded-xl font-bold hover:bg-gray-50 transition-colors"
                    >
                        취소
                    </button>
                    <button
                        onClick={handleSave}
                        className="flex-1 py-4 bg-[#54738C] text-white rounded-xl font-bold hover:bg-[#435C70] transition-colors"
                    >
                        저장
                    </button>
                </div>
            </div>
        </div>
    );
}
