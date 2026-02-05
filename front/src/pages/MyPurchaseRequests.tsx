import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import { getReceivedRequestsAllApi, getSentRequestsApi, deletePurchaseRequestApi } from "@/api/purchase";
import { type PurchaseOfferResponse } from "@/types/purchase";
import { formatPrice } from "@/utils/price";
import { Trash2 } from "lucide-react";

type TabType = "sent" | "received";

export default function MyPurchaseRequests() {
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const activeTab = (searchParams.get("tab") as TabType) || "sent";

    // Data states
    const [sentRequests, setSentRequests] = useState<PurchaseOfferResponse[]>([]);
    const [receivedRequests, setReceivedRequests] = useState<PurchaseOfferResponse[]>([]);

    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Delete handling state
    const [deleteModalOpen, setDeleteModalOpen] = useState(false);
    const [selectedRequestId, setSelectedRequestId] = useState<number | null>(null);
    const [toastMessage, setToastMessage] = useState<string | null>(null);

    // Initial fetch / Tab change fetch
    // To ensure counts are visible immediately, we fetch ALL data on mount.
    useEffect(() => {
        fetchAllRequests();
    }, []);

    // Auto-hide toast
    useEffect(() => {
        if (toastMessage) {
            const timer = setTimeout(() => {
                setToastMessage(null);
            }, 3000);
            return () => clearTimeout(timer);
        }
    }, [toastMessage]);

    // Scroll to top on mount
    useEffect(() => {
        window.scrollTo(0, 0);
    }, []);

    const fetchAllRequests = async () => {
        try {
            setIsLoading(true);
            setError(null);

            // Execute both requests in parallel
            const [sentRes, receivedRes] = await Promise.all([
                getSentRequestsApi({ page: 1, size: 100 }), // Fetching more to get accurate count if possible, or rely on totalElements if API returns it
                getReceivedRequestsAllApi({ page: 1, size: 100 })
            ]);

            setSentRequests(sentRes.items);
            setReceivedRequests(receivedRes.items);
        } catch (err) {
            console.error(err);
            setError("요청을 불러오는 중 오류가 발생했습니다.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleTabChange = (tab: TabType) => {
        setSearchParams({ tab });
    };

    // Delete handlers
    const handleDeleteClick = (e: React.MouseEvent, requestId: number) => {
        e.stopPropagation();
        setSelectedRequestId(requestId);
        setDeleteModalOpen(true);
    };

    const confirmDelete = async () => {
        if (!selectedRequestId) return;

        try {
            await deletePurchaseRequestApi(selectedRequestId);

            // Optimistic update: remove from list
            setSentRequests((prev) => prev.filter((item) => item.requestId !== selectedRequestId));

            setToastMessage("구매요청을 취소했어요.");
            setDeleteModalOpen(false);
            setSelectedRequestId(null);
        } catch (err) {
            console.error("Failed to delete request:", err);
            // Check if 404
            // @ts-ignore
            if (err.response?.status === 404) {
                setToastMessage("이미 취소된 요청입니다.");
                // Sync list
                setSentRequests((prev) => prev.filter((item) => item.requestId !== selectedRequestId));
                setDeleteModalOpen(false);
            } else {
                setToastMessage("취소에 실패했어요. 다시 시도해주세요.");
            }
        }
    };

    const cancelDelete = () => {
        setDeleteModalOpen(false);
        setSelectedRequestId(null);
    };

    // Helper to get current list
    const currentList = activeTab === "sent" ? sentRequests : receivedRequests;

    return (
        <div className="min-h-screen bg-white">
            <Header
                title="구매요청 목록"
                showBackButton
                onBack={() => navigate("/my-page")}
            />

            <div className="pt-[64px] pb-20 max-w-md mx-auto w-full box-border flex flex-col h-[100dvh]">
                {/* Tabs */}
                <div className="flex border-b border-gray-200">
                    <button
                        className={`flex-1 py-3 text-sm font-medium transition-colors ${activeTab === "sent"
                            ? "text-black border-b-2 border-black"
                            : "text-gray-400 hover:text-gray-600"
                            }`}
                        onClick={() => handleTabChange("sent")}
                    >
                        내가 보낸 구매요청 {sentRequests.length > 0 && `(${sentRequests.length})`}
                    </button>
                    <button
                        className={`flex-1 py-3 text-sm font-medium transition-colors ${activeTab === "received"
                            ? "text-black border-b-2 border-black"
                            : "text-gray-400 hover:text-gray-600"
                            }`}
                        onClick={() => handleTabChange("received")}
                    >
                        내가 받은 구매요청 {receivedRequests.length > 0 && `(${receivedRequests.length})`}
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto px-4 py-4">
                    {isLoading ? (
                        <div className="flex justify-center py-10">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
                        </div>
                    ) : error ? (
                        <div className="text-center py-10">
                            <p className="text-red-500 mb-4">{error}</p>
                            <button
                                onClick={fetchAllRequests}
                                className="text-sm text-gray-600 underline"
                            >
                                다시 시도
                            </button>
                        </div>
                    ) : currentList.length === 0 ? (
                        <div className="text-center py-20 text-gray-500">
                            {activeTab === "sent" ? "보낸 구매요청이 없습니다." : "받은 구매요청이 없습니다."}
                        </div>
                    ) : (
                        <div className="flex flex-col gap-4">
                            {currentList.map((item) => (
                                <div
                                    key={item.requestId}
                                    className="relative w-full flex items-center gap-4 p-4 rounded-lg border border-gray-100 shadow-sm cursor-pointer hover:bg-gray-50 transition-colors"
                                    onClick={() => navigate(`/product/${item.clothesId}`)}
                                >
                                    {/* 의류 썸네일 */}
                                    <div className="w-16 h-16 rounded-md overflow-hidden bg-gray-100 flex-shrink-0">
                                        {item.clothesImageUrl ? (
                                            <img
                                                src={item.clothesImageUrl}
                                                alt="Clothing"
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center text-xs text-gray-400">
                                                No Image
                                            </div>
                                        )}
                                    </div>

                                    {/* 정보 */}
                                    <div className="flex-1 min-w-0 pr-8">
                                        <p className="text-sm font-bold text-gray-900">
                                            제안가: {formatPrice(item.offerPrice)}원
                                        </p>
                                        <p className="text-xs text-gray-500 mt-1 break-all">
                                            {activeTab === "sent" ? "판매자: " : "제안자: "}
                                            {activeTab === "sent" ? item.receiverNickname : item.offererNickname}
                                        </p>
                                    </div>

                                    {/* 휴지통 아이콘 (Sent 탭일 경우에만) */}
                                    {activeTab === "sent" && (
                                        <button
                                            onClick={(e) => handleDeleteClick(e, item.requestId)}
                                            className="absolute right-2 top-1/2 -translate-y-1/2 p-3 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors active:scale-90"
                                        >
                                            <Trash2 size={20} />
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Confirmation Modal */}
            {deleteModalOpen && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-xl w-full max-w-xs p-6 animate-in fade-in zoom-in-95">
                        <h3 className="text-lg font-bold text-gray-900 mb-2">구매요청을 취소할까요?</h3>
                        <p className="text-sm text-gray-500 mb-6">취소하면 되돌릴 수 없습니다.</p>
                        <div className="flex gap-3">
                            <button
                                onClick={cancelDelete}
                                className="flex-1 py-3 text-sm font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                            >
                                취소
                            </button>
                            <button
                                onClick={confirmDelete}
                                className="flex-1 py-3 text-sm font-bold text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors"
                            >
                                확인
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Toast Notification */}
            {toastMessage && (
                <div className="fixed bottom-24 left-1/2 -translate-x-1/2 bg-gray-900/90 text-white px-4 py-2.5 rounded-full text-sm font-medium shadow-lg animate-in fade-in slide-in-from-bottom-5 z-50 whitespace-nowrap">
                    {toastMessage}
                </div>
            )}
            <BottomNav />
        </div>
    );
}
