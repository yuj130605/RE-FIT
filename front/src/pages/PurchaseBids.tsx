import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { useSelector } from "react-redux";
import { ChevronLeft, Clock, CheckCircle, Eye, X } from "lucide-react";
import BottomNav from "@/components/BottomNav";
import FloatingChatButton from "@/components/FloatingChatButton";
import { getUserPurchaseHistoryApi } from "@/api/user";
import { confirmTradeByBuyerApi, cancelTradeApi } from "@/api/trade";
import type { TradeHistoryResponse } from "@/types/trade";
import type { RootState } from "@/store";
import { formatFullDate } from "@/utils/dateUtils";

export default function PurchaseBids() {
  const navigate = useNavigate();
  const userId = useSelector((state: RootState) => state.auth.userId);
  const [activeTab, setActiveTab] = useState<"TRADING" | "COMPLETED">("TRADING");
  const [purchases, setPurchases] = useState<TradeHistoryResponse[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // 모달 상태
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedPurchase, setSelectedPurchase] = useState<TradeHistoryResponse | null>(null);

  useEffect(() => {
    if (userId) {
      loadPurchases();
    }
  }, [userId, activeTab]);

  const loadPurchases = async () => {
    if (!userId) return;
    setIsLoading(true);
    try {
      const response = await getUserPurchaseHistoryApi(userId, {
        status: activeTab,
        page: 1,
      });
      setPurchases(response?.content || []);
    } catch (error) {
      console.error("Failed to load purchase history:", error);
      setPurchases([]);
    } finally {
      setIsLoading(false);
    }
  };

  // 상세보기
  const handleViewDetail = (purchase: TradeHistoryResponse) => {
    navigate(`/product/${purchase.clothesId}`);
  };

  // 거래 취소
  const handleCancelTransaction = (purchase: TradeHistoryResponse) => {
    setSelectedPurchase(purchase);
    setShowCancelModal(true);
  };

  const confirmCancel = async () => {
    if (!selectedPurchase) return;
    
    if (selectedPurchase.sellerConfirmed) {
        alert("판매자가 이미 확정하여 취소할 수 없습니다.");
        return;
    }

    try {
        await cancelTradeApi(selectedPurchase.tradeId);
        loadPurchases();
        setShowCancelModal(false);
        setSelectedPurchase(null);
    } catch (error) {
        console.error("Failed to cancel trade:", error);
        alert("거래 취소에 실패했습니다.");
    }
  };

  // 구매 확정
  const handleConfirmPurchase = (purchase: TradeHistoryResponse) => {
    setSelectedPurchase(purchase);
    setShowConfirmModal(true);
  };

  const confirmPurchase = async () => {
    if (!selectedPurchase) return;
    try {
        await confirmTradeByBuyerApi(selectedPurchase.tradeId);
        loadPurchases();
        setShowConfirmModal(false);
        setSelectedPurchase(null);
    } catch (error) {
        console.error("Failed to confirm trade:", error);
        alert("구매 확정에 실패했습니다.");
    }
  };

  return (
    <div className="min-h-screen bg-white max-w-md mx-auto pb-20">
      {/* Header */}
      <div className="bg-white px-4 py-3 shadow-sm flex items-center justify-between sticky top-0 z-10">
        <button onClick={() => navigate(-1)} className="p-1.5 hover:bg-gray-100 rounded-lg">
          <ChevronLeft className="w-5 h-5 text-gray-600" />
        </button>
        <h1 className="flex-1 text-center text-lg font-bold text-gray-900 pr-10">
          구매 내역
        </h1>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200">
        <button
          onClick={() => setActiveTab("TRADING")}
          className={`flex-1 py-3 text-sm font-medium transition-colors relative ${activeTab === "TRADING"
              ? "text-[#54738C]"
              : "text-gray-500"
            }`}
        >
          거래중
          {activeTab === "TRADING" && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#54738C]" />
          )}
        </button>
        <button
          onClick={() => setActiveTab("COMPLETED")}
          className={`flex-1 py-3 text-sm font-medium transition-colors relative ${activeTab === "COMPLETED"
              ? "text-[#54738C]"
              : "text-gray-500"
            }`}
        >
          구매완료
          {activeTab === "COMPLETED" && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#54738C]" />
          )}
        </button>
      </div>

      {/* Transaction List */}
      <div className="p-4 space-y-3">
        {isLoading ? (
            <div className="text-center py-10 text-gray-500">로딩 중...</div>
        ) : purchases && purchases.length > 0 ? (
          purchases.map((purchase) => (
            <div
              key={purchase.tradeId}
              className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100"
            >
              {/* Product Info */}
              <div className="flex gap-3 mb-3">
                <img
                  src={purchase.imageUrl}
                  alt={purchase.productName}
                  className="w-20 h-20 object-cover rounded-lg"
                />
                <div className="flex-1">
                  <div className="flex items-start justify-between mb-1">
                    <h3 className="font-semibold text-gray-900">
                      {purchase.productName}
                    </h3>
                    {purchase.status === "TRADING" && (
                      <span className="text-xs font-medium px-2 py-1 rounded-full bg-yellow-50 text-yellow-600 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        거래중
                      </span>
                    )}
                    {purchase.status === "COMPLETED" && (
                      <span className="text-xs font-medium px-2 py-1 rounded-full bg-green-50 text-green-600 flex items-center gap-1">
                        <CheckCircle className="w-3 h-3" />
                        완료
                      </span>
                    )}
                     {purchase.status === "CANCELLED" && (
                        <span className="text-xs font-medium px-2 py-1 rounded-full bg-red-50 text-red-600 flex items-center gap-1">
                            <X className="w-3 h-3" />
                            취소됨
                        </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-500 mb-1">
                    판매자: {purchase.counterpartName}
                  </p>
                  <p className="text-base font-bold text-gray-900">
                    ₩{purchase.price.toLocaleString()}
                  </p>
                  <p className="text-xs text-gray-400 mt-1">{formatFullDate(purchase.createdAt)}</p>
                </div>
              </div>

              {/* Action Buttons - 거래중일 때만 표시 */}
              {purchase.status === "TRADING" && (
                <div className="flex gap-2">
                  {/* 상세보기 */}
                  <button
                    onClick={() => handleViewDetail(purchase)}
                    className="flex-1 py-2 border border-gray-300 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-50 flex items-center justify-center gap-1"
                  >
                    <Eye className="w-4 h-4" />
                    상세보기
                  </button>

                  {/* 거래 취소 */}
                  <button
                    onClick={() => handleCancelTransaction(purchase)}
                    disabled={purchase.sellerConfirmed}
                    className={`flex-1 py-2 border rounded-xl text-sm font-medium ${purchase.sellerConfirmed
                        ? "border-gray-200 text-gray-400 bg-gray-50 cursor-not-allowed"
                        : "border-gray-300 text-gray-700 hover:bg-gray-50"
                      }`}
                  >
                    거래 취소
                  </button>

                  {/* 구매 확정 */}
                  <button
                    onClick={() => handleConfirmPurchase(purchase)}
                    disabled={purchase.buyerConfirmed}
                    className={`flex-1 py-2 rounded-xl text-sm font-medium ${purchase.buyerConfirmed
                        ? "bg-gray-200 text-gray-500 cursor-not-allowed"
                        : "bg-[#54738C] text-white hover:bg-[#435c70]"
                      }`}
                  >
                    {purchase.buyerConfirmed ? "확정완료" : "구매 확정"}
                  </button>
                </div>
              )}
            </div>
          ))
        ) : (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-3">
              <CheckCircle className="w-8 h-8 text-gray-400" />
            </div>
            <p className="text-gray-500 text-center">
              {activeTab === "TRADING" ? "거래중인 구매 내역이 없습니다" : "구매 완료 내역이 없습니다"}
            </p>
          </div>
        )}
      </div>

      {/* Bottom Navigation */}
      <BottomNav currentPage="myPage" />
      <FloatingChatButton />

      {/* 모달 */}
      {showCancelModal && selectedPurchase && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg shadow-lg w-80">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900">거래 취소</h3>
              <button onClick={() => setShowCancelModal(false)} className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors">
                <X className="w-5 h-5 text-gray-600" />
              </button>
            </div>
            <p className="text-sm text-gray-500 mb-4">
              {selectedPurchase.productName} 거래를 취소하시겠습니까?
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setShowCancelModal(false)}
                className="flex-1 py-2 border border-gray-300 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-50 transition-colors"
              >
                취소
              </button>
              <button
                onClick={confirmCancel}
                className="flex-1 py-2 bg-red-500 text-white rounded-xl text-sm font-medium hover:bg-red-600 transition-colors"
              >
                확인
              </button>
            </div>
          </div>
        </div>
      )}

      {showConfirmModal && selectedPurchase && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg shadow-lg w-80">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900">구매 확정</h3>
              <button onClick={() => setShowConfirmModal(false)} className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors">
                <X className="w-5 h-5 text-gray-600" />
              </button>
            </div>
            <p className="text-sm text-gray-500 mb-4">
              {selectedPurchase.productName} 구매를 확정하시겠습니까?
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setShowConfirmModal(false)}
                className="flex-1 py-2 border border-gray-300 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-50 transition-colors"
              >
                취소
              </button>
              <button
                onClick={confirmPurchase}
                className="flex-1 py-2 bg-[#54738C] text-white rounded-xl text-sm font-medium hover:bg-[#435c70] transition-colors"
              >
                확인
              </button>
            </div>
          </div>
        </div>
      )}

      {showDetailModal && selectedPurchase && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg shadow-lg w-80">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900">상세 정보</h3>
              <button onClick={() => setShowDetailModal(false)} className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors">
                <X className="w-5 h-5 text-gray-600" />
              </button>
            </div>
            <div className="flex gap-3 mb-3">
              <img
                src={selectedPurchase.imageUrl}
                alt={selectedPurchase.productName}
                className="w-20 h-20 object-cover rounded-lg"
              />
              <div className="flex-1">
                <div className="flex items-start justify-between mb-1">
                  <h3 className="font-semibold text-gray-900">
                    {selectedPurchase.productName}
                  </h3>
                  {selectedPurchase.status === "TRADING" && (
                    <span className="text-xs font-medium px-2 py-1 rounded-full bg-yellow-50 text-yellow-600 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      거래중
                    </span>
                  )}
                  {selectedPurchase.status === "COMPLETED" && (
                    <span className="text-xs font-medium px-2 py-1 rounded-full bg-green-50 text-green-600 flex items-center gap-1">
                      <CheckCircle className="w-3 h-3" />
                      완료
                    </span>
                  )}
                   {selectedPurchase.status === "CANCELLED" && (
                    <span className="text-xs font-medium px-2 py-1 rounded-full bg-red-50 text-red-600 flex items-center gap-1">
                      <X className="w-3 h-3" />
                      취소됨
                    </span>
                  )}
                </div>
                <p className="text-sm text-gray-500 mb-1">
                  판매자: {selectedPurchase.counterpartName}
                </p>
                <p className="text-base font-bold text-gray-900">
                  ₩{selectedPurchase.price.toLocaleString()}
                </p>
                <p className="text-xs text-gray-400 mt-1">{formatFullDate(selectedPurchase.createdAt)}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}