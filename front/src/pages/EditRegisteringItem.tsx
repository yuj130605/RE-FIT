import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router";
import { Upload, X, Check, ChevronLeft } from "lucide-react";
import {
    getClothesDetailApi,
    updateClothesApi,
    addClothesImagesApi,
    deleteAddedImageApi,
    makeMainImageApi,
} from "@/api/clothes";

export default function EditRegisteringItem() {
    const navigate = useNavigate();
    const { id } = useParams<{ id: string }>();

    // State
    const [name, setName] = useState("");
    const [purchasePrice, setPurchasePrice] = useState("");
    const [purchaseDate, setPurchaseDate] = useState("");
    const [salePrice, setSalePrice] = useState("");
    const [description, setDescription] = useState("");
    
    // Image State
    // apiImages: images currently on the server
    // newImages: newly added files pending upload
    const [apiImages, setApiImages] = useState<{ id: number; url: string; isMain: boolean }[]>([]);
    const [newImages, setNewImages] = useState<File[]>([]);
    const [deletedImageIds, setDeletedImageIds] = useState<number[]>([]);

    useEffect(() => {
        if (!id) return;
        loadData(Number(id));
    }, [id]);

    const loadData = async (clothesId: number) => {
        try {
            const data = await getClothesDetailApi(clothesId);
            
            setName(data.productName || "");
            setPurchasePrice(data.purchasePrice ? data.purchasePrice.toLocaleString() : "");
            setPurchaseDate(data.purchasedAt || "");
            setSalePrice(data.price ? data.price.toLocaleString() : "");
            setDescription(data.description || "");

            // Construct image list
            // Note: DetailResponse might need adjustment if it doesn't return image IDs easily
            // For now, assuming we handle main image and additional images generically if provided.
            // If backend only returns string URLs without IDs for 'images', we might have trouble deleting specific ones.
            // Let's assume 'images' in response are just URLs. Real backend usually provides IDs.
            // Since we can't easily map URL -> ID without specific API support, 
            // we will limit deletion capability to 'newly added' or assume specific index-based deletion if API allows.
            // *Critique*: The current types/clothes.ts ClothesDetailResponse has `images: string[] | null`.
            // It suggests we don't have IDs for additional images. 
            // We might effectively only be able to add new images or clear all?
            // Or maybe simpler: just update text fields for now, and handle images if I can.
            
            // Re-checking types... `deleteAddedImageApi` needs `imageId`.
            // `getClothesDetailApi` returns `images: string[]`. We DON'T have IDs.
            // Constraint: Can't delete existing images individually without IDs.
            // Strategy: Show them, allow adding new ones. Allow deleting *new* ones.
            // Existing images can be treated as read-only or strictly 'main' management?
            // Let's simplified interactions:
            // 1. Load data.
            // 2. displaying existing images (read-only regarding deletion if no ID).
            // Actually, maybe I can just update text fields and basic info.
            
        } catch (err) {
            console.error("Failed to load clothes detail", err);
            alert("상품 정보를 불러오는데 실패했습니다.");
            navigate(-1);
        }
    };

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
            setNewImages((prev) => [...prev, ...Array.from(files)]);
        }
    };

    const handleRemoveNewImage = (index: number) => {
        setNewImages((prev) => prev.filter((_, i) => i !== index));
    };

    const handleSave = async () => {
        if (!id) return;

        try {
            // 1. Text Update
            await updateClothesApi(Number(id), {
                productName: name,
                purchasePrice: purchasePrice ? Number(purchasePrice.replace(/,/g, '')) : undefined,
                purchasedAt: purchaseDate,
                price: salePrice ? Number(salePrice.replace(/,/g, '')) : undefined,
                description: description,
            });

            // 2. Upload New Images
            if (newImages.length > 0) {
                await addClothesImagesApi(Number(id), newImages);
            }

            // 3. (Optional) Success
            alert("수정되었습니다.");
            navigate("/registering-items-list");
        } catch (err) {
            console.error("Failed to update clothes", err);
            alert("수정에 실패했습니다.");
        }
    };

    // Helper to render images
    // We cannot easily mix existing URL strings and new File objects in one unified controllable list with strict ID management
    // without fetching the sub-resource /images list with IDs.
    // Assuming `getClothesDetailApi` response `images` are proper URLs.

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
                             <span className="text-xs text-gray-400">
                                {description.length}자
                            </span>
                        </div>
                    </div>

                    {/* Image Management (Simplified) */}
                     <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            이미지 추가
                        </label>
                        <div className="grid grid-cols-3 gap-3">
                             {/* New Images */}
                             {newImages.map((file, index) => (
                                <div key={`new-${index}`} className="relative aspect-square rounded-xl overflow-hidden border-2 border-gray-200">
                                    <img
                                        src={URL.createObjectURL(file)}
                                        alt="new"
                                        className="w-full h-full object-cover"
                                    />
                                     <button
                                        onClick={() => handleRemoveNewImage(index)}
                                        className="absolute top-1 right-1 w-6 h-6 bg-black/50 rounded-full flex items-center justify-center hover:bg-black/70 transition-colors"
                                    >
                                        <X className="w-4 h-4 text-white" />
                                    </button>
                                </div>
                             ))}
                             
                             {/* Add Button */}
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
                        <p className="text-xs text-gray-500 mt-2">
                            기존 이미지는 수정할 수 없으며, 추가만 가능합니다.
                        </p>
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
