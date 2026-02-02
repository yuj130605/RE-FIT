import { useState } from "react";
import { X } from "lucide-react";
import DateTimePicker from "@/components/DateTimePicker";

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

  if (!isOpen) return null;

  const handleSubmit = () => {
    if (!auctionEndAt) {
      alert("경매 종료일을 입력해주세요");
      return;
    }
    onSubmit(auctionEndAt);
  };

  return (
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

        <div className="space-y-4">
          {/* 최소 입찰가 (고정값, 구매 요청 금액) */}
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-2">
              최소 입찰가 <span className="text-[#F57F7A]">*</span>
            </label>
            <div className="relative">
              <input
                type="text"
                value={`₩${minimumBid.toLocaleString()}`}
                readOnly
                className="w-full px-4 py-3 border border-gray-300 rounded-xl bg-gray-50 text-gray-700 cursor-not-allowed"
              />
            </div>
            <p className="text-xs text-gray-500 mt-1">
              수락한 구매 요청 금액이 최소 입찰가로 설정됩니다
            </p>
          </div>

          {/* 경매 종료일 (필수) */}
          <DateTimePicker
            value={auctionEndAt}
            onChange={setAuctionEndAt}
            minDate={new Date()}
            label="경매 종료일"
            required
          />

          <button
            onClick={handleSubmit}
            className="w-full py-3.5 bg-[#F57F7A] text-white rounded-xl font-bold hover:bg-[#F57F7A]/90 transition-colors"
          >
            경매 시작하기
          </button>
        </div>
      </div>
    </div>
  );
}
