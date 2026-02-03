import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { useSelector } from "react-redux";
import { ChevronLeft, Clock, CheckCircle, Eye, X } from "lucide-react";
import BottomNav from "@/components/BottomNav";
import FloatingChatButton from "@/components/FloatingChatButton";
import { getUserSalesHistoryApi } from "@/api/user";
import { confirmTradeBySellerApi, cancelTradeApi } from "@/api/trade";
import type { TradeHistoryResponse } from "@/types/trade";
import type { RootState } from "@/store";
import { formatFullDate } from "@/utils/dateUtils";

export default function SalesHistory() {
  const navigate = useNavigate();
  const userId = useSelector((state: RootState) => state.auth.userId);
  const [activeTab, setActiveTab] = useState<"TRADING" | "CONFIRMED">("TRADING");
  const [sales, setSales] = useState<TradeHistoryResponse[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => {
        setToastMessage("");
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  // 모달 상태
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [selectedSale, setSelectedSale] = useState<TradeHistoryResponse | null>(null);

  useEffect(() => {
    if (userId) {
      loadSales();
    }
  }, [userId, activeTab]);

  const loadSales = async () => {
    if (!userId) return;
    setIsLoading(true);
    try {
      const response = await getUserSalesHistoryApi(userId, {
        status: activeTab,
        page: 1,
      });
      setSales(response?.items || []);
    } catch (error) {
      console.error("Failed to load sales history:", error);
      setSales([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleViewDetail = (sale: TradeHistoryResponse) => {
    navigate(`/product/${sale.clothesId}`);
  };

  const handleCancelTransaction = (sale: TradeHistoryResponse) => {
    setSelectedSale(sale);
    setShowCancelModal(true);
  };

  const confirmCancel = async () => {
    if (!selectedSale) return;
    try {
      await cancelTradeApi(selectedSale.tradeId);
      loadSales();
      setShowCancelModal(false);
      setSelectedSale(null);
    } catch (error) {
      console.error("Failed to cancel trade:", error);
      setToastMessage("거래 취소에 실패했습니다.");
    }
  };

  const handleConfirmSale = (sale: TradeHistoryResponse) => {
    setSelectedSale(sale);
    setShowConfirmModal(true);
  };

  const confirmSale = async () => {
    if (!selectedSale) return;
    try {
      await confirmTradeBySellerApi(selectedSale.tradeId);
      loadSales();
      setShowConfirmModal(false);
      setSelectedSale(null);
    } catch (error) {
      console.error("Failed to confirm trade:", error);
      setToastMessage("판매 확정에 실패했습니다.");
    }
  };

  return (
    <div className="min-h-screen bg-white max-w-md mx-auto pb-20">
      <div className="bg-white px-4 py-3 shadow-sm flex items-center justify-between sticky top-0 z-10">
        <button onClick={() => {
          if (window.history.state && window.history.state.idx > 0) {
            navigate(-1);
          } else {
            navigate("/my-page", { replace: true });
          }
        }} className="p-1.5 hover:bg-gray-100 rounded-lg">
          <ChevronLeft className="w-5 h-5 text-gray-600" />
        </button>
        <h1 className="flex-1 text-center text-lg font-bold text-gray-900 pr-10">
          판매 내역
        </h1>
      </div>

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
          onClick={() => setActiveTab("CONFIRMED")}
          className={`flex-1 py-3 text-sm font-medium transition-colors relative ${activeTab === "CONFIRMED"
            ? "text-[#54738C]"
            : "text-gray-500"
            }`}
        >
          판매완료
          {activeTab === "CONFIRMED" && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#54738C]" />
          )}
        </button>
      </div>

      <div className="p-4 space-y-3">
        {isLoading ? (
          <div className="text-center py-10 text-gray-500">로딩 중...</div>
        ) : sales && sales.length > 0 ? (
          sales.map((sale) => (
            <div
              key={sale.tradeId}
              className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100"
            >
              <div className="flex gap-3 mb-3">
                <img
                  src={sale.imageUrl}
                  alt={sale.productName}
                  className="w-20 h-20 object-cover rounded-lg"
                />
                <div className="flex-1">
                  <div className="flex items-start justify-between mb-1">
                    <h3 className="font-semibold text-gray-900 break-words">
                      제품명: {sale.productName}
                    </h3>
                    {sale.status === "TRADING" && (
                      <span className="text-xs font-medium px-2 py-1 rounded-full bg-yellow-50 text-yellow-600 flex items-center gap-1 shrink-0">
                        <Clock className="w-3 h-3" />
                        거래중
                      </span>
                    )}
                    {sale.status === "CONFIRMED" && (
                      <span className="text-xs font-medium px-2 py-1 rounded-full bg-green-50 text-green-600 flex items-center gap-1 shrink-0">
                        <CheckCircle className="w-3 h-3" />
                        완료
                      </span>
                    )}
                    {sale.status === "CANCELED" && (
                      <span className="text-xs font-medium px-2 py-1 rounded-full bg-red-50 text-red-600 flex items-center gap-1 shrink-0">
                        <X className="w-3 h-3" />
                        취소됨
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-500 mb-1 break-words">
                    구매자: {sale.counterpartNickname}
                  </p>
                  <p className="text-base font-bold text-gray-900">
                    {sale.price.toLocaleString()}원
                  </p>
                  <p className="text-xs text-gray-400 mt-1">거래 날짜: {formatFullDate(sale.createdAt)}</p>
                </div>
              </div>

              {sale.status === "TRADING" && (
                <div className="flex gap-2">
                  <button
                    onClick={() => handleViewDetail(sale)}
                    className="flex-1 py-2 border border-gray-300 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-50 flex items-center justify-center gap-1"
                  >
                    <Eye className="w-4 h-4" />
                    상세보기
                  </button>

                  <button
                    onClick={() => handleCancelTransaction(sale)}
                    disabled={sale.sellerConfirmed}
                    className={`flex-1 py-2 border rounded-xl text-sm font-medium ${sale.sellerConfirmed
                      ? "border-gray-300 bg-gray-100 text-gray-400 cursor-not-allowed"
                      : "border-gray-300 text-gray-700 hover:bg-gray-50"
                      }`}
                  >
                    거래 취소
                  </button>

                  <button
                    onClick={() => handleConfirmSale(sale)}
                    disabled={sale.sellerConfirmed}
                    className={`flex-1 py-2 rounded-xl text-sm font-medium ${sale.sellerConfirmed
                      ? "bg-gray-200 text-gray-500 cursor-not-allowed"
                      : "bg-[#54738C] text-white hover:bg-[#435c70]"
                      }`}
                  >
                    {sale.sellerConfirmed ? "확정완료" : "판매 확정"}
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
              {activeTab === "TRADING" ? "거래중인 판매 내역이 없습니다" : "판매 완료 내역이 없습니다"}
            </p>
          </div>
        )}
      </div>

      <BottomNav currentPage="myPage" />

      {showCancelModal && selectedSale && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 max-w-md mx-auto">
          <div className="bg-white p-6 rounded-2xl shadow-lg w-80 mx-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900">거래 취소</h3>
              <button onClick={() => setShowCancelModal(false)} className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors">
                <X className="w-5 h-5 text-gray-600" />
              </button>
            </div>
            <p className="text-sm text-gray-600 mb-6">
              <span className="font-semibold">{selectedSale.productName}</span> 거래를 취소하시겠습니까?
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowCancelModal(false)}
                className="flex-1 py-3 border border-gray-300 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-50 transition-colors"
              >
                아니오
              </button>
              <button
                onClick={confirmCancel}
                className="flex-1 py-3 bg-[#F57F7A] text-white rounded-xl text-sm font-medium hover:bg-[#F57F7A]/90 transition-colors"
              >
                취소하기
              </button>
            </div>
          </div>
        </div>
      )}

      {showConfirmModal && selectedSale && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 max-w-md mx-auto">
          <div className="bg-white p-6 rounded-2xl shadow-lg w-80 mx-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900">판매 확정</h3>
              <button onClick={() => setShowConfirmModal(false)} className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors">
                <X className="w-5 h-5 text-gray-600" />
              </button>
            </div>
            <p className="text-sm text-gray-600 mb-2">
              <span className="font-semibold">{selectedSale.productName}</span> 판매를 확정하시겠습니까?
            </p>
            <p className="text-xs text-gray-500 mb-6">
              확정 후 구매자는 거래를 취소할 수 없습니다.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowConfirmModal(false)}
                className="flex-1 py-3 border border-gray-300 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-50 transition-colors"
              >
                취소
              </button>
              <button
                onClick={confirmSale}
                className="flex-1 py-3 bg-[#54738C] text-white rounded-xl text-sm font-medium hover:bg-[#435c70] transition-colors"
              >
                확정하기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {
        toastMessage && (
          <div className="fixed bottom-24 left-1/2 transform -translate-x-1/2 px-6 py-3 bg-gray-800/90 text-white rounded-full text-sm font-medium shadow-lg z-50 animate-fade-in-up transition-opacity duration-300">
            {toastMessage}
          </div>
        )
      }
    </div>
  );
}