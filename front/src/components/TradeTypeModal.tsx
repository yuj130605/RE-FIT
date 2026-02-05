import { ShoppingBag, Gavel, X } from 'lucide-react';

interface TradeTypeModalProps {
  isOpen: boolean;
  onClose: () => void;
  offerPrice: number;
  onDirectTrade: () => void;
  onAuction: () => void;
}

export default function TradeTypeModal({
  isOpen,
  onClose,
  offerPrice,
  onDirectTrade,
  onAuction,
}: TradeTypeModalProps) {
  if (!isOpen) return null;

  return (
    <div onClick={onClose} className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-end justify-center max-w-md mx-auto">
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-t-3xl w-full p-5 pb-8 animate-slide-up shadow-2xl"
      >
        {/* Header */}
        <div className="text-center mb-6">
          <h2 className="text-lg font-bold text-gray-900 mb-1">거래 방식 선택</h2>
          <p className="text-sm text-gray-500">
            제안 금액 <span className="font-bold text-[#54738C]">{offerPrice.toLocaleString()}원</span>
          </p>
        </div>

        {/* Buttons */}
        <div className="space-y-3">
          <button
            onClick={onDirectTrade}
            className="flex items-center justify-center gap-2 w-full py-4 bg-[#54738C] text-white rounded-full font-bold text-[15px] active:scale-[0.98] transition-all shadow-md"
          >
            <ShoppingBag size={18} />
            즉시거래
          </button>
          <button
            onClick={onAuction}
            className="flex items-center justify-center gap-2 w-full py-4 bg-[#F57F7A] text-white rounded-full font-bold text-[15px] active:scale-[0.98] transition-all shadow-md"
          >
            <Gavel size={18} />
            경매 등록
          </button>
          <button
            onClick={onClose}
            className="w-full py-3.5 bg-gray-100 text-gray-600 rounded-full font-medium text-sm active:bg-gray-200 transition-colors"
          >
            취소
          </button>
        </div>
      </div>
    </div>
  );
}