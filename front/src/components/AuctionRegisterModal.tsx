import { useState, useEffect } from "react";
import { X, AlertCircle } from "lucide-react";
import DateTimePicker from "@/components/DateTimePicker";
import ConfirmModal from "@/components/ConfirmModal";

interface AuctionRegisterModalProps {
  isOpen: boolean;
  onClose: () => void;
  minimumBid: number;
  onSubmit: (auctionEndAt: string) => void;
}

export default function AuctionRegisterModal({
  isOpen,
  onClose,
  minimumBid,
  onSubmit,
}: AuctionRegisterModalProps) {
  const [auctionEndAt, setAuctionEndAt] = useState("");
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => {
        setToastMessage("");
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  if (!isOpen) return null;

  const handleSubmit = () => {
    if (!auctionEndAt) {
      setToastMessage("경매 종료일을 입력해주세요");
      return;
    }
    setIsConfirmOpen(true);
  };

  const handleFinalConfirm = () => {
    onSubmit(auctionEndAt);
  };

  const formatDateTime = (isoString: string) => {
    if (!isoString) return "";
    const date = new Date(isoString);
    return date.toLocaleString("ko-KR", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  return (
    <>
      <div onClick={onClose} className="fixed inset-0 bg-black/50 z-50 flex items-end max-w-md mx-auto">
        <div onClick={(e) => e.stopPropagation()} className="bg-white w-full rounded-t-3xl p-6 max-h-[90vh] overflow-y-auto animate-slide-up">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-gray-900">경매 등록</h2>
            <button
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center hover:bg-gray-100 rounded-full transition-colors"
            >
              <X className="w-6 h-6 text-gray-500" />
            </button>
          </div>

          <div className="space-y-6">
            <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4 flex gap-3">
              <AlertCircle className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-amber-800 leading-relaxed">
                경매가 시작되면 상품 정보를 <strong>수정하거나 삭제할 수 없습니다. </strong>
                경매 기간과 최소 입찰가를 다시 한번 확인해주세요.
              </p>
            </div>

            {/* 최소 입찰가 (고정값, 구매 요청 금액) */}
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2 ml-1">
                최소 입찰가
              </label>
              <div className="relative">
                <div className="w-full px-4 py-3.5 bg-gray-50 border border-transparent rounded-2xl text-gray-900 font-bold text-lg">
                  ₩ {minimumBid.toLocaleString()}
                </div>
              </div>
              <p className="text-[10px] text-gray-500 mt-2 ml-1">
                ※ 수락한 구매 요청 금액이 입찰 시작가로 설정됩니다.
              </p>
            </div>

            {/* 경매 종료일 (필수) */}
            <DateTimePicker
              value={auctionEndAt}
              onChange={setAuctionEndAt}
              minDate={new Date()}
              label="경매 종료 일시"
              required
            />

            <button
              onClick={handleSubmit}
              className="w-full py-4 bg-[#F57F7A] text-white rounded-2xl font-bold text-lg shadow-lg shadow-[#F57F7A]/20 hover:bg-[#e46b66] active:scale-[0.98] transition-all mt-4"
            >
              경매 시작하기
            </button>
          </div>
        </div>
      </div>

      {/* Toast Notification */}
      {
        toastMessage && (
          <div className="fixed bottom-24 left-1/2 transform -translate-x-1/2 px-6 py-3 bg-gray-800/90 text-white rounded-full text-sm font-medium shadow-lg z-50 animate-fade-in-up transition-opacity duration-300">
            {toastMessage}
          </div>
        )
      }

      <ConfirmModal
        isOpen={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        onConfirm={handleFinalConfirm}
        title="경매 등록 확인"
        confirmLabel="시작하기"
        message={
          <div className="space-y-4">
            <p className="font-medium text-gray-900">설정하신 정보로 경매를 시작하시겠습니까?</p>

            <div className="bg-gray-50 rounded-2xl p-4 space-y-2 text-xs border border-gray-100">
              <div className="flex justify-between">
                <span className="text-gray-500">최소 입찰가</span>
                <span className="font-bold text-gray-900">₩ {minimumBid.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">종료 일시</span>
                <span className="font-bold text-gray-900 text-right">{formatDateTime(auctionEndAt)}</span>
              </div>
            </div>

            <p className="text-[11px] text-[#F57F7A] font-semibold flex gap-1 items-start">
              <AlertCircle size={14} className="flex-shrink-0 mt-0.5" />
              <span>경매 시작 후에는 수정 및 삭제가 불가능합니다.</span>
            </p>
          </div>
        }
      />
    </>
  );
}
