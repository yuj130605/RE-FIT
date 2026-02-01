import { X, TrendingUp } from "lucide-react";

interface BidHistoryItem {
  bidder: string;
  bidPrice: number;
  time: string;
}

interface BidHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  bids: BidHistoryItem[];
  currentPrice: number;
  minimumBid: number;
  bidCount: number;
}

export default function BidHistoryModal({
  isOpen,
  onClose,
  bids,
  currentPrice,
  minimumBid,
  bidCount,
}: BidHistoryModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-end max-w-md mx-auto">
      <div className="bg-white w-full rounded-t-3xl p-6 max-h-[80vh] overflow-y-auto animate-slide-up">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-gray-900">입찰 내역</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center hover:bg-gray-100 rounded-full transition-colors"
          >
            <X className="w-6 h-6 text-gray-500" />
          </button>
        </div>

        {/* 경매 요약 정보 */}
        <div className="bg-gradient-to-r from-[#54738C]/10 to-[#F57F7A]/10 rounded-2xl p-4 mb-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-600">현재 최고가</span>
            <div className="flex items-center gap-1">
              <TrendingUp className="w-4 h-4 text-[#F57F7A]" />
              <span className="text-xs text-gray-500">총 {bidCount}회 입찰</span>
            </div>
          </div>
          <p className="text-2xl font-bold text-[#54738C] mb-1">
            ₩{currentPrice.toLocaleString()}
          </p>
          <p className="text-xs text-gray-500">
            시작가 ₩{minimumBid.toLocaleString()}
          </p>
        </div>

        {/* 입찰 목록 */}
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">
            입찰자 목록 ({bids.length})
          </h3>
          {bids.length > 0 ? (
            bids.map((bid, index) => (
              <div
                key={index}
                className={`flex items-center justify-between p-4 rounded-xl transition-all ${
                  index === 0
                    ? "bg-gradient-to-r from-[#F57F7A]/20 to-[#F57F7A]/10 border-2 border-[#F57F7A]"
                    : "bg-gray-50 border border-gray-200"
                }`}
              >
                <div className="flex items-center gap-3">
                  {index === 0 && (
                    <div className="w-8 h-8 bg-[#F57F7A] rounded-full flex items-center justify-center">
                      <span className="text-white text-xs font-bold">1위</span>
                    </div>
                  )}
                  {index > 0 && (
                    <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center">
                      <span className="text-white text-xs font-bold">{index + 1}</span>
                    </div>
                  )}
                  <div>
                    <p
                      className={`text-sm font-semibold ${
                        index === 0 ? "text-[#F57F7A]" : "text-gray-900"
                      }`}
                    >
                      {bid.bidder}
                    </p>
                    <p className="text-xs text-gray-500">{bid.time}</p>
                  </div>
                </div>
                <p
                  className={`text-base font-bold ${
                    index === 0 ? "text-[#F57F7A]" : "text-gray-900"
                  }`}
                >
                  ₩{bid.bidPrice.toLocaleString()}
                </p>
              </div>
            ))
          ) : (
            <div className="flex flex-col items-center justify-center py-12">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-3">
                <TrendingUp className="w-8 h-8 text-gray-400" />
              </div>
              <p className="text-gray-500 text-center">아직 입찰이 없습니다</p>
            </div>
          )}
        </div>

        {/* 입찰 팁 */}
        {bids.length > 0 && (
          <div className="mt-6 p-4 bg-blue-50 rounded-xl">
            <p className="text-xs text-gray-600">
              💡 <span className="font-semibold">팁:</span> 경매가 종료되면 최고 입찰자와 자동으로 채팅방이 생성됩니다.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
