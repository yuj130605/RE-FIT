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
    <div onClick={onClose} className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center max-w-md mx-auto p-6">
      <div onClick={(e) => e.stopPropagation()} className="bg-white rounded-2xl p-6 w-full max-w-sm">
        <h2 className="text-xl font-bold text-gray-900 mb-2">거래 방식 선택</h2>
        <p className="text-sm text-gray-600 mb-6">
          제안 금액: <span className="font-bold text-[#54738C]">₩{offerPrice.toLocaleString()}</span>
        </p>

        <div className="space-y-3">
          <button
            onClick={onDirectTrade}
            className="w-full py-4 bg-[#54738C] text-white rounded-xl font-bold hover:bg-[#435c70] transition-colors"
          >
            즉시거래
          </button>
          <button
            onClick={onAuction}
            className="w-full py-4 bg-[#F57F7A] text-white rounded-xl font-bold hover:bg-[#F57F7A]/90 transition-colors"
          >
            경매 등록
          </button>
          <button
            onClick={onClose}
            className="w-full py-4 bg-gray-100 text-gray-700 rounded-xl font-medium hover:bg-gray-200 transition-colors"
          >
            취소
          </button>
        </div>
      </div>
    </div>
  );
}