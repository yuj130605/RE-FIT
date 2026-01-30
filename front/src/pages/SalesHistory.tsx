import { useState } from "react";
import { useNavigate } from "react-router";
import { ChevronLeft, Clock, CheckCircle, Eye, X } from "lucide-react";
import BottomNav from "@/components/BottomNav";
import FloatingChatButton from "@/components/FloatingChatButton";

// 거래 상태 타입
type TransactionStatus = "ongoing" | "completed" | "cancelled";

interface SaleTransaction {
  id: string;
  productName: string;
  price: number;
  image: string;
  date: string;
  status: TransactionStatus;
  buyerName: string;
  sellerConfirmed: boolean; // 판매자가 판매 확정했는지
  buyerConfirmed: boolean; // 구매자가 구매 확정했는지
}

// Mock 판매 내역 데이터
const mockSales: SaleTransaction[] = [
  {
    id: "s1",
    productName: "와이드 데님",
    price: 78000,
    image: "https://images.unsplash.com/photo-1542272604-787c3835535d?w=200&h=200&fit=crop",
    date: "2024.01.20",
    status: "ongoing",
    buyerName: "데님러버",
    sellerConfirmed: false,
    buyerConfirmed: false,
  },
  {
    id: "s2",
    productName: "오버핏 후드",
    price: 125000,
    image: "https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=200&h=200&fit=crop",
    date: "2024.01.22",
    status: "ongoing",
    buyerName: "후디마니아",
    sellerConfirmed: true,
    buyerConfirmed: false,
  },
  {
    id: "s3",
    productName: "니트 가디건",
    price: 50000,
    image: "https://images.unsplash.com/photo-1434389677669-e08b4cac3105?w=200&h=200&fit=crop",
    date: "2024.01.05",
    status: "completed",
    buyerName: "니트러버",
    sellerConfirmed: true,
    buyerConfirmed: true,
  },
  {
    id: "s4",
    productName: "체크 셔츠",
    price: 38000,
    image: "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=200&h=200&fit=crop",
    date: "2024.01.03",
    status: "completed",
    buyerName: "셔츠콜렉터",
    sellerConfirmed: true,
    buyerConfirmed: true,
  },
];

export default function SalesHistory() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<"ongoing" | "completed">("ongoing");
  const [sales, setSales] = useState<SaleTransaction[]>(mockSales);

  // 모달 상태
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedSale, setSelectedSale] = useState<SaleTransaction | null>(null);

  // 현재 탭에 맞는 거래만 필터링
  const filteredSales = sales.filter(s =>
    activeTab === "ongoing" ? s.status === "ongoing" : s.status === "completed"
  );

  // 상세보기
  const handleViewDetail = (sale: SaleTransaction) => {
    navigate(`/product/${sale.id}`);
  };

  // 거래 취소
  const handleCancelTransaction = (sale: SaleTransaction) => {
    setSelectedSale(sale);
    setShowCancelModal(true);
  };

  const confirmCancel = () => {
    if (!selectedSale) return;

    setSales(prev =>
      prev.map(s =>
        s.id === selectedSale.id
          ? { ...s, status: "cancelled" as TransactionStatus }
          : s
      )
    );
    setShowCancelModal(false);
    setSelectedSale(null);
  };

  // 판매 확정
  const handleConfirmSale = (sale: SaleTransaction) => {
    setSelectedSale(sale);
    setShowConfirmModal(true);
  };

  const confirmSale = () => {
    if (!selectedSale) return;

    setSales(prev =>
      prev.map(s =>
        s.id === selectedSale.id
          ? { ...s, sellerConfirmed: true }
          : s
      )
    );
    setShowConfirmModal(false);
    setSelectedSale(null);
  };

  return (
    <div className="min-h-screen bg-white max-w-md mx-auto pb-20">
      {/* Header */}
      <div className="bg-white px-4 py-3 shadow-sm flex items-center justify-between sticky top-0 z-10">
        <button onClick={() => navigate(-1)} className="p-1.5 hover:bg-gray-100 rounded-lg">
          <ChevronLeft className="w-5 h-5 text-gray-600" />
        </button>
        <h1 className="flex-1 text-center text-lg font-bold text-gray-900 pr-10">
          판매 내역
        </h1>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200">
        <button
          onClick={() => setActiveTab("ongoing")}
          className={`flex-1 py-3 text-sm font-medium transition-colors relative ${activeTab === "ongoing"
            ? "text-[#54738C]"
            : "text-gray-500"
            }`}
        >
          거래중
          {activeTab === "ongoing" && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#54738C]" />
          )}
        </button>
        <button
          onClick={() => setActiveTab("completed")}
          className={`flex-1 py-3 text-sm font-medium transition-colors relative ${activeTab === "completed"
            ? "text-[#54738C]"
            : "text-gray-500"
            }`}
        >
          판매완료
          {activeTab === "completed" && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#54738C]" />
          )}
        </button>
      </div>

      {/* Transaction List */}
      <div className="p-4 space-y-3">
        {filteredSales.length > 0 ? (
          filteredSales.map((sale) => (
            <div
              key={sale.id}
              className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100"
            >
              {/* Product Info */}
              <div className="flex gap-3 mb-3">
                <img
                  src={sale.image}
                  alt={sale.productName}
                  className="w-20 h-20 object-cover rounded-lg"
                />
                <div className="flex-1">
                  <div className="flex items-start justify-between mb-1">
                    <h3 className="font-semibold text-gray-900">
                      {sale.productName}
                    </h3>
                    {sale.status === "ongoing" && (
                      <span className="text-xs font-medium px-2 py-1 rounded-full bg-yellow-50 text-yellow-600 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        거래중
                      </span>
                    )}
                    {sale.status === "completed" && (
                      <span className="text-xs font-medium px-2 py-1 rounded-full bg-green-50 text-green-600 flex items-center gap-1">
                        <CheckCircle className="w-3 h-3" />
                        완료
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-500 mb-1">
                    구매자: {sale.buyerName}
                  </p>
                  <p className="text-base font-bold text-gray-900">
                    ₩{sale.price.toLocaleString()}
                  </p>
                  <p className="text-xs text-gray-400 mt-1">{sale.date}</p>
                </div>
              </div>

              {/* Action Buttons - 거래중일 때만 표시 */}
              {sale.status === "ongoing" && (
                <div className="flex gap-2">
                  {/* 상세보기 */}
                  <button
                    onClick={() => handleViewDetail(sale)}
                    className="flex-1 py-2 border border-gray-300 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-50 flex items-center justify-center gap-1"
                  >
                    <Eye className="w-4 h-4" />
                    상세보기
                  </button>

                  {/* 거래 취소 */}
                  <button
                    onClick={() => handleCancelTransaction(sale)}
                    className="flex-1 py-2 border border-gray-300 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-50"
                  >
                    거래 취소
                  </button>

                  {/* 판매 확정 */}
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
              {activeTab === "ongoing" ? "거래중인 판매 내역이 없습니다" : "판매 완료 내역이 없습니다"}
            </p>
          </div>
        )}
      </div>

      {/* Bottom Navigation */}
      <BottomNav currentPage="myPage" />
      <FloatingChatButton />

      {/* 거래 취소 모달 */}
      {showCancelModal && selectedSale && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 max-w-md mx-auto">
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

      {/* 판매 확정 모달 */}
      {showConfirmModal && selectedSale && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 max-w-md mx-auto">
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

      {/* 상세 정보 모달 */}
      {showDetailModal && selectedSale && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 max-w-md mx-auto">
          <div className="bg-white p-6 rounded-2xl shadow-lg w-80 mx-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900">거래 상세</h3>
              <button onClick={() => setShowDetailModal(false)} className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors">
                <X className="w-5 h-5 text-gray-600" />
              </button>
            </div>
            <div className="flex gap-3 mb-4">
              <img
                src={selectedSale.image}
                alt={selectedSale.productName}
                className="w-20 h-20 object-cover rounded-xl"
              />
              <div className="flex-1">
                <h4 className="font-semibold text-gray-900 mb-1">
                  {selectedSale.productName}
                </h4>
                <p className="text-sm text-gray-500 mb-1">
                  구매자: {selectedSale.buyerName}
                </p>
                <p className="text-base font-bold text-[#54738C]">
                  ₩{selectedSale.price.toLocaleString()}
                </p>
              </div>
            </div>
            <div className="space-y-2 mb-4">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">거래일</span>
                <span className="font-medium text-gray-900">{selectedSale.date}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">상태</span>
                {selectedSale.status === "ongoing" ? (
                  <span className="text-yellow-600 font-medium">거래중</span>
                ) : (
                  <span className="text-green-600 font-medium">완료</span>
                )}
              </div>
            </div>
            <button
              onClick={() => setShowDetailModal(false)}
              className="w-full py-3 bg-gray-100 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-200 transition-colors"
            >
              닫기
            </button>
          </div>
        </div>
      )}
    </div>
  );
}