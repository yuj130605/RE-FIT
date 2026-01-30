import { useState } from "react";
import { useNavigate } from "react-router";
import { ChevronLeft, Plus, Edit } from "lucide-react";
import BottomNav from "@/components/BottomNav";

// Mock data - 실제로는 Redux나 Context에서 가져올 데이터
const mockItems = [
    {
        id: "item_1",
        image: "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?w=400",
        category: "아우터 > 코트",
        majorCategory: "아우터",
        subCategory: "코트",
        name: "울 코트",
        purchasePrice: "150000",
        purchaseDate: "2024-01-15",
        salePrice: "120000",
        isPrivate: false,
    },
];

export default function RegisteringItemsList() {
    const navigate = useNavigate();
    const [items, setItems] = useState(mockItems);

    const getImageUrl = (img: any) => {
        if (typeof img === 'string') return img;
        if (img instanceof File) return URL.createObjectURL(img);
        return '';
    };

    const handleUpdateItem = (itemId: string, updates: any) => {
        setItems(prevItems =>
            prevItems.map(item =>
                item.id === itemId ? { ...item, ...updates } : item
            )
        );
    };

    const handleFinalSubmit = () => {
        // TODO: 최종 등록 API 호출
        alert("옷장에 등록되었습니다!");
        navigate("/closet");
    };

    return (
        <div className="min-h-screen bg-white max-w-md mx-auto pb-24">
            {/* Header */}
            <div className="fixed top-0 left-0 right-0 bg-white z-50 max-w-md mx-auto border-b border-gray-100">
                <div className="flex items-center justify-between px-4 h-[56px]">
                    <button
                        onClick={() => navigate("/closet")}
                        className="w-10 h-10 flex items-center justify-center hover:bg-gray-50 rounded-full transition-colors"
                    >
                        <ChevronLeft className="w-6 h-6" />
                    </button>
                    <h1 className="text-base font-semibold">등록 중인 옷 목록</h1>
                    <div className="w-10" />
                </div>
            </div>

            <div className="pt-[60px] pb-24 px-4">
                {/* Items List */}
                <div className="space-y-3">
                    {items.map((item) => {
                        return (
                            <div key={item.id} className="bg-white border border-gray-200 rounded-xl p-3">
                                {/* Image */}
                                <div className="aspect-square rounded-lg overflow-hidden mb-3 bg-gray-100 relative">
                                    {item.image ? (
                                        <img
                                            src={getImageUrl(item.image)}
                                            alt={item.name || "상품 이미지"}
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center text-gray-400 text-sm">
                                            이미지 없음
                                        </div>
                                    )}
                                </div>

                                {/* Info */}
                                <div className="space-y-1.5 mb-3">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs text-gray-500">카테고리</span>
                                        <span className="text-xs font-medium text-gray-900">{item.category}</span>
                                    </div>
                                    {item.name && (
                                        <div className="flex items-center justify-between">
                                            <span className="text-xs text-gray-500">상품명</span>
                                            <span className="text-xs font-medium text-gray-900">{item.name}</span>
                                        </div>
                                    )}
                                    {item.purchasePrice && (
                                        <div className="flex items-center justify-between">
                                            <span className="text-xs text-gray-500">구매가격</span>
                                            <span className="text-xs font-medium text-gray-900">₩{parseInt(item.purchasePrice).toLocaleString()}</span>
                                        </div>
                                    )}
                                    {item.purchaseDate && (
                                        <div className="flex items-center justify-between">
                                            <span className="text-xs text-gray-500">구매일시</span>
                                            <span className="text-xs font-medium text-gray-900">{item.purchaseDate}</span>
                                        </div>
                                    )}
                                    {item.salePrice && (
                                        <div className="flex items-center justify-between">
                                            <span className="text-xs text-gray-500">판매희망가</span>
                                            <span className="text-xs font-medium text-[#F57F7A]">₩{parseInt(item.salePrice).toLocaleString()}</span>
                                        </div>
                                    )}
                                </div>

                                {/* Private Toggle */}
                                <div className="flex items-center justify-between mb-3 p-2.5 bg-gray-50 rounded-lg">
                                    <span className="text-xs font-medium text-gray-700">비공개로 등록</span>
                                    <button
                                        onClick={() => handleUpdateItem(item.id, { isPrivate: !item.isPrivate })}
                                        className={`relative w-11 h-6 rounded-full transition-colors ${item.isPrivate ? "bg-[#54738C]" : "bg-gray-300"
                                            }`}
                                    >
                                        <span
                                            className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform ${item.isPrivate ? "translate-x-5" : "translate-x-0"
                                                }`}
                                        />
                                    </button>
                                </div>

                                {/* Edit/Sales Info Button */}
                                {!item.isPrivate && (
                                    <button
                                        onClick={() => navigate(`/edit-registering-item/${item.id}`, { state: { itemId: item.id } })}
                                        className="w-full py-2.5 bg-[#54738C] text-white rounded-lg text-sm font-medium hover:bg-[#435C70] transition-colors flex items-center justify-center gap-1.5"
                                    >
                                        <Edit className="w-4 h-4" />
                                        판매 정보 추가 입력하기
                                    </button>
                                )}
                            </div>
                        );
                    })}
                </div>

                {/* Add More Button */}
                <button
                    onClick={() => navigate("/add-clothes", { state: { fromRegisteringList: true } })}
                    className="w-full mt-4 py-3 bg-white border-2 border-[#54738C] text-[#54738C] rounded-xl text-sm font-semibold hover:bg-[#54738C] hover:text-white transition-colors flex items-center justify-center gap-2"
                >
                    <Plus className="w-4 h-4" />
                    옷 추가 등록하기
                </button>

                {/* Final Submit Button */}
                <button
                    onClick={handleFinalSubmit}
                    className="w-full mt-3 py-3 bg-[#F57F7A] text-white rounded-xl text-sm font-semibold hover:bg-[#e56b66] transition-colors"
                >
                    옷장에 등록하기
                </button>
            </div>

            {/* Bottom Navigation */}
            <BottomNav currentPage="closet" />
        </div>
    );
}
