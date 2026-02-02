import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import Header from "@/components/Header";
import { getReceivedRequestsAllApi } from "@/api/purchase";
import { type PurchaseRequestDto } from "@/types/purchase";
import { formatPrice } from "@/utils/price";

export default function ReceivedPurchaseRequests() {
    const navigate = useNavigate();
    const [requests, setRequests] = useState<PurchaseRequestDto[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        fetchRequests();
    }, []);

    const fetchRequests = async () => {
        try {
            setIsLoading(true);
            setError(null);
            const response = await getReceivedRequestsAllApi({ page: 1, size: 100 }); // TODO: Pagination
            console.log("Received requests:", response.items);
            setRequests(response.items);
        } catch (err) {
            console.error(err);
            setError("구매 요청을 불러오는 중 오류가 발생했습니다.");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-white">
            <Header title="요청받은 구매요청" showBackButton />

            <div className="pt-[60px] px-4 pb-20 max-w-md mx-auto w-full box-border overflow-y-auto">
                {isLoading ? (
                    <div className="flex justify-center py-10">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
                    </div>
                ) : error ? (
                    <div className="text-center py-10">
                        <p className="text-red-500 mb-4">{error}</p>
                        <button
                            onClick={fetchRequests}
                            className="text-sm text-gray-600 underline"
                        >
                            다시 시도
                        </button>
                    </div>
                ) : requests.length === 0 ? (
                    <div className="text-center py-20 text-gray-500">
                        요청받은 구매요청이 없습니다.
                    </div>
                ) : (
                    <div className="flex flex-col gap-4">
                        {requests.map((request) => (
                            <div
                                key={request.requestId}
                                className="w-full flex items-center gap-4 p-4 rounded-lg border border-gray-100 shadow-sm cursor-pointer hover:bg-gray-50 transition-colors"
                                onClick={() => navigate(`/product/${request.clothesId}`)}
                            >
                                {/* 의류 썸네일 */}
                                <div className="w-16 h-16 rounded-md overflow-hidden bg-gray-100 flex-shrink-0">
                                    {request.clothesImageUrl ? (
                                        <img
                                            src={request.clothesImageUrl}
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
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-bold text-gray-900">
                                        제안가: {formatPrice(request.offerPrice)}원
                                    </p>
                                    <p
                                        className="text-xs text-gray-500 mt-1 truncate"
                                        style={{
                                            overflow: "hidden",
                                            textOverflow: "ellipsis",
                                            whiteSpace: "nowrap"
                                        }}
                                    >
                                        제안자: {request.offererNickname}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
