import { useState } from "react";
import { useNavigate } from "react-router";
import { ChevronLeft, Clock, CheckCircle, Eye, X, AlertTriangle } from "lucide-react";
import BottomNav from "@/components/BottomNav";
import FloatingChatButton from "@/components/FloatingChatButton";

// 거래 상태 타입
type TransactionStatus = "ongoing" | "completed" | "cancelled";

interface PurchaseTransaction {
  id: string;
  productName: string;
  price: number;
  image: string;
  date: string;
  status: TransactionStatus;
  sellerName: string;
  sellerConfirmed: boolean; // 판매자가 판매 확정했는지
  buyerConfirmed: boolean; // 구매자가 구매 확정했는지
}

// Mock 구매 내역 데이터
const mockPurchases: PurchaseTransaction[] = [
  {
    id: "p1",
    productName: "캔버스 스니커즈",
    price: 92000,
    image: "https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?w=200&h=200&fit=crop",
    date: "2024.01.15",
    status: "ongoing",
    sellerName: "스니커헤드",
    sellerConfirmed: false,
    buyerConfirmed: false,
  },
  {
    id: "p2",
    productName: "레더 재킷",
    price: 185000,
    image: "https://images.unsplash.com/photo-1551028719-00167b16eac5?w=200&h=200&fit=crop",
    date: "2024.01.10",
    status: "completed",
    sellerName: "레더마스터",
    sellerConfirmed: true,
    buyerConfirmed: true,
  },
  {
    id: "p3",
    productName: "와이드 데님",
    price: 78000,
    image: "https://images.unsplash.com/photo-1542272604-787c3835535d?w=200&h=200&fit=crop",
    date: "2024.01.20",
    status: "ongoing",
    sellerName: "데님러버",
    sellerConfirmed: true,
    buyerConfirmed: false,
  },
  {
    id: "p4",
    productName: "오버핏 후드",
    price: 125000,
    image: "https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=200&h=200&fit=crop",
    date: "2024.01.22",
    status: "ongoing",
    sellerName: "후디마니아",
    sellerConfirmed: false,
    buyerConfirmed: false,
  },
  {
    id: "p5",
    productName: "니트 가디건",
    price: 50000,
    image: "https://images.unsplash.com/photo-1434389677669-e08b4cac3105?w=200&h=200&fit=crop",
    date: "2024.01.05",
    status: "completed",
    sellerName: "니트러버",
    sellerConfirmed: true,
    buyerConfirmed: true,
  },
];

export default function PurchaseBids() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<"ongoing" | "completed">("ongoing");
  const [purchases, setPurchases] = useState<PurchaseTransaction[]>(mockPurchases);

  // 모달 상태
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedPurchase, setSelectedPurchase] = useState<PurchaseTransaction | null>(null);

  // 현재 탭에 맞는 거래만 필터링
  const filteredPurchases = purchases.filter(p =>
    activeTab === "ongoing" ? p.status === "ongoing" : p.status === "completed"
  );

  // 상세보기
  const handleViewDetail = (purchase: PurchaseTransaction) => {
    navigate(`/product/${purchase.id}`);
  };

  // 거래 취소
  const handleCancelTransaction = (purchase: PurchaseTransaction) => {
    setSelectedPurchase(purchase);
    setShowCancelModal(true);
  };

  const confirmCancel = () => {
    if (!selectedPurchase) return;

    // 판매자가 판매 확정한 경우 구매자는 취소 불가
    if (selectedPurchase.sellerConfirmed) {
      return;
    }

    setPurchases(prev =>
      prev.map(p =>
        p.id === selectedPurchase.id
          ? { ...p, status: "cancelled" as TransactionStatus }
          : p
      )
    );
    setShowCancelModal(false);
    setSelectedPurchase(null);
  };

  // 구매 확정
  const handleConfirmPurchase = (purchase: PurchaseTransaction) => {
    setSelectedPurchase(purchase);
    setShowConfirmModal(true);
  };

  const confirmPurchase = () => {
    if (!selectedPurchase) return;

    setPurchases(prev =>
      prev.map(p =>
        p.id === selectedPurchase.id
          ? { ...p, buyerConfirmed: true, status: "completed" as TransactionStatus }
          : p
      )
    );
    setShowConfirmModal(false);
    setSelectedPurchase(null);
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
          구매완료
          {activeTab === "completed" && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#54738C]" />
          )}
        </button>
      </div>

      {/* Transaction List */}
      <div className="p-4 space-y-3">
        {filteredPurchases.length > 0 ? (
          filteredPurchases.map((purchase) => (
            <div
              key={purchase.id}
              className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100"
            >
              {/* Product Info */}
              <div className="flex gap-3 mb-3">
                <img
                  src={purchase.image}
                  alt={purchase.productName}
                  className="w-20 h-20 object-cover rounded-lg"
                />
                <div className="flex-1">
                  <div className="flex items-start justify-between mb-1">
                    <h3 className="font-semibold text-gray-900">
                      {purchase.productName}
                    </h3>
                    {purchase.status === "ongoing" && (
                      <span className="text-xs font-medium px-2 py-1 rounded-full bg-yellow-50 text-yellow-600 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        거래중
                      </span>
                    )}
                    {purchase.status === "completed" && (
                      <span className="text-xs font-medium px-2 py-1 rounded-full bg-green-50 text-green-600 flex items-center gap-1">
                        <CheckCircle className="w-3 h-3" />
                        완료
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-500 mb-1">
                    판매자: {purchase.sellerName}
                  </p>
                  <p className="text-base font-bold text-gray-900">
                    ₩{purchase.price.toLocaleString()}
                  </p>
                  <p className="text-xs text-gray-400 mt-1">{purchase.date}</p>
                </div>
              </div>

              {/* Action Buttons - 거래중일 때만 표시 */}
              {purchase.status === "ongoing" && (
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
              {activeTab === "ongoing" ? "거래중인 구매 내역이 없습니다" : "구매 완료 내역이 없습니다"}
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
              <button onClick={() => setShowCancelModal(false)} className="p-1.5 hover:bg-gray-100 rounded-lg">
                <X className="w-5 h-5 text-gray-600" />
              </button>
            </div>
            <p className="text-sm text-gray-500 mb-4">
              {selectedPurchase.productName} 거래를 취소하시겠습니까?
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setShowCancelModal(false)}
                className="flex-1 py-2 border border-gray-300 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-50"
              >
                취소
              </button>
              <button
                onClick={confirmCancel}
                className="flex-1 py-2 bg-red-500 text-white rounded-xl text-sm font-medium hover:bg-red-600"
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
              <button onClick={() => setShowConfirmModal(false)} className="p-1.5 hover:bg-gray-100 rounded-lg">
                <X className="w-5 h-5 text-gray-600" />
              </button>
            </div>
            <p className="text-sm text-gray-500 mb-4">
              {selectedPurchase.productName} 구매를 확정하시겠습니까?
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setShowConfirmModal(false)}
                className="flex-1 py-2 border border-gray-300 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-50"
              >
                취소
              </button>
              <button
                onClick={confirmPurchase}
                className="flex-1 py-2 bg-[#54738C] text-white rounded-xl text-sm font-medium hover:bg-[#435c70]"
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
              <button onClick={() => setShowDetailModal(false)} className="p-1.5 hover:bg-gray-100 rounded-lg">
                <X className="w-5 h-5 text-gray-600" />
              </button>
            </div>
            <div className="flex gap-3 mb-3">
              <img
                src={selectedPurchase.image}
                alt={selectedPurchase.productName}
                className="w-20 h-20 object-cover rounded-lg"
              />
              <div className="flex-1">
                <div className="flex items-start justify-between mb-1">
                  <h3 className="font-semibold text-gray-900">
                    {selectedPurchase.productName}
                  </h3>
                  {selectedPurchase.status === "ongoing" && (
                    <span className="text-xs font-medium px-2 py-1 rounded-full bg-yellow-50 text-yellow-600 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      거래중
                    </span>
                  )}
                  {selectedPurchase.status === "completed" && (
                    <span className="text-xs font-medium px-2 py-1 rounded-full bg-green-50 text-green-600 flex items-center gap-1">
                      <CheckCircle className="w-3 h-3" />
                      완료
                    </span>
                  )}
                </div>
                <p className="text-sm text-gray-500 mb-1">
                  판매자: {selectedPurchase.sellerName}
                </p>
                <p className="text-base font-bold text-gray-900">
                  ₩{selectedPurchase.price.toLocaleString()}
                </p>
                <p className="text-xs text-gray-400 mt-1">{selectedPurchase.date}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}