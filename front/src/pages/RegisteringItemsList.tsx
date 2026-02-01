import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { ChevronLeft, Plus, Edit } from "lucide-react";
import BottomNav from "@/components/BottomNav";
import { getMyClothesApi, toggleClothesVisibilityApi, registClothesApi } from "@/api/clothes";
import type { MyClothes } from "@/types/clothes";
import { useSelector, useDispatch } from "react-redux";
import type { RootState } from "@/store";
import { clearPendingItems } from "@/features/registering/registeringSlice";

export default function RegisteringItemsList() {
    const navigate = useNavigate();
    const [items, setItems] = useState<MyClothes.Item[]>([]);
    const [isLoading, setIsLoading] = useState(false);

    // Redux에서 userId 가져오기
    const userId = useSelector((state: RootState) => state.auth.userId);
    const pending = useSelector((state: RootState) => state.registering.pending);
    const dispatch = useDispatch();

    useEffect(() => {
        if (userId) {
            loadItems();
        }
    }, [userId]);

    const loadItems = async () => {
        if (!userId) return;

        setIsLoading(true);
        try {
            const response = await getMyClothesApi(userId, {
                page: 1,
                size: 100 // Fetching enough items for now
            });
            setItems(response?.items || []);
        } catch (error) {
            console.error("Failed to load items:", error);
            setItems([]);
        } finally {
            setIsLoading(false);
        }
    };

    const getImageUrl = (url: string) => {
        return url; // Assuming URL is fully qualified or handled by img tag
    };

    const handleToggleVisibility = async (item: MyClothes.Item) => {
        try {
            await toggleClothesVisibilityApi(item.clothesId);
            // Optimistic update
            setItems(prevItems =>
                prevItems.map(i =>
                    i.clothesId === item.clothesId
                        ? { ...i, isPrivate: i.isPrivate === 1 ? 0 : 1 }
                        : i
                )
            );
        } catch (error) {
            console.error("Failed to toggle visibility:", error);
            alert("공개 상태 변경에 실패했습니다.");
        }
    };

    const handleFinalSubmit = async () => {
        if (pending && pending.length > 0) {
            try {
                await registClothesApi({ request: pending });
                dispatch(clearPendingItems());
                alert("옷장에 등록되었습니다.");
                navigate("/closet");
            } catch (error) {
                console.error("Failed to register pending items:", error);
                alert("등록에 실패했습니다.");
            }
        } else {
            // No pending items, just navigate back
            navigate("/closet");
        }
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
                    {isLoading ? (
                        <div className="text-center py-10 text-gray-500">로딩 중...</div>
                    ) : items && items.length > 0 ? (
                        items.map((item) => {
                            const isPrivate = item.isPrivate === 1;
                            const categoryStr = item.category
                                ? (item.category.majorCategory
                                    ? `${item.category.majorCategory} > ${item.category.subCategory}`
                                    : item.category.subCategory)
                                : "카테고리 없음";

                            return (
                                <div key={item.clothesId} className="bg-white border border-gray-200 rounded-xl p-3">
                                    {/* Image */}
                                    <div className="aspect-square rounded-lg overflow-hidden mb-3 bg-gray-100 relative">
                                        {item.imageUrl ? (
                                            <img
                                                src={getImageUrl(item.imageUrl)}
                                                alt={item.productName || "상품 이미지"}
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
                                            <span className="text-xs font-medium text-gray-900">{categoryStr}</span>
                                        </div>
                                        {item.productName && (
                                            <div className="flex items-center justify-between">
                                                <span className="text-xs text-gray-500">상품명</span>
                                                <span className="text-xs font-medium text-gray-900">{item.productName}</span>
                                            </div>
                                        )}
                                        {item.purchasePrice !== undefined && item.purchasePrice !== null && (
                                            <div className="flex items-center justify-between">
                                                <span className="text-xs text-gray-500">구매가격</span>
                                                <span className="text-xs font-medium text-gray-900">₩{item.purchasePrice.toLocaleString()}</span>
                                            </div>
                                        )}
                                        {item.purchasedAt && (
                                            <div className="flex items-center justify-between">
                                                <span className="text-xs text-gray-500">구매일시</span>
                                                <span className="text-xs font-medium text-gray-900">{item.purchasedAt.split('T')[0]}</span>
                                            </div>
                                        )}
                                        {/* Sale Price is not directly available in MyClothes.Item, omitted for now or requires separate fetch per item */}
                                    </div>

                                    {/* Private Toggle */}
                                    <div className="flex items-center justify-between mb-3 p-2.5 bg-gray-50 rounded-lg">
                                        <span className="text-xs font-medium text-gray-700">비공개로 등록</span>
                                        <button
                                            onClick={() => handleToggleVisibility(item)}
                                            className={`relative w-11 h-6 rounded-full transition-colors ${isPrivate ? "bg-[#54738C]" : "bg-gray-300"
                                                }`}
                                        >
                                            <span
                                                className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform ${isPrivate ? "translate-x-5" : "translate-x-0"
                                                    }`}
                                            />
                                        </button>
                                    </div>

                                    {/* Edit/Sales Info Button */}
                                    {!isPrivate && (
                                        <button
                                            onClick={() => navigate(`/edit-registering-item/${item.clothesId}`, { state: { itemId: item.clothesId } })}
                                            className="w-full py-2.5 bg-[#54738C] text-white rounded-lg text-sm font-medium hover:bg-[#435C70] transition-colors flex items-center justify-center gap-1.5"
                                        >
                                            <Edit className="w-4 h-4" />
                                            판매 정보 추가 입력하기
                                        </button>
                                    )}
                                </div>
                            );
                        })
                    ) : (
                        <div className="text-center py-10 text-gray-500">등록된 옷이 없습니다.</div>
                    )}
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
