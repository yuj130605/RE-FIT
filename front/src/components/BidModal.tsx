import { useState, useEffect } from "react";
import { X } from "lucide-react";

const MAX_BID = 2100000000; // 21억

interface BidModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentPrice: number;
  onSubmit: (bidAmount: number) => void;
  isHighestBidder?: boolean;
}

export default function BidModal({
  isOpen,
  onClose,
  currentPrice,
  onSubmit,
  isHighestBidder = false,
}: BidModalProps) {
  const [bidAmount, setBidAmount] = useState(currentPrice ? (currentPrice + 100).toString() : "100");
  const [bidError, setBidError] = useState("");

  useEffect(() => {
    if (isOpen) {
      const initialBid = currentPrice ? Math.min(currentPrice + 100, MAX_BID) : 100;
      setBidAmount(initialBid.toString());
      setBidError("");
    }
  }, [isOpen, currentPrice]);

  if (!isOpen) return null;

  const handleClose = () => {
    onClose();
    setBidAmount("");
    setBidError("");
  };

  const validate = (value: number) => {
    if (isNaN(value) || value <= 0) {
      return "올바른 입찰 금액을 입력해주세요";
    }
    if (currentPrice == MAX_BID) {
      return "최고값 입니다";
    }
    if (value <= currentPrice) {
      return `현재가(${currentPrice.toLocaleString()}원)보다 높은 금액을 입력해주세요`;
    }
    if (value % 100 !== 0) {
      return "입찰 금액은 100원 단위로 입력해주세요";
    }
    return "";
  };

  const handleAmountChange = (value: string) => {
    let numValue = value.replace(/[^0-9]/g, ''); // Ensure only numbers

    // Check constraints immediately on input
    if (numValue !== "") {
      let parsed = parseInt(numValue);
      if (parsed > MAX_BID) {
        parsed = MAX_BID;
        numValue = parsed.toString();
      }
      const err = validate(parsed);
      setBidError(err);
    } else {
      setBidError("");
    }
    setBidAmount(numValue);
  };

  const handleQuickIncrease = (amount: number) => {
    const currentBidValue = parseInt(bidAmount) || currentPrice;
    let newBidValue = currentBidValue + amount;

    if (newBidValue > MAX_BID) {
      newBidValue = MAX_BID;
    }

    setBidAmount(newBidValue.toString());
    setBidError(validate(newBidValue));
  };

  const handleSubmit = () => {
    const bidValue = parseInt(bidAmount);
    const error = validate(bidValue);

    if (error) {
      setBidError(error);
      return;
    }

    onSubmit(bidValue);
    handleClose();
  };

  return (
    <div onClick={handleClose} className="fixed inset-0 bg-black/50 z-50 flex items-end max-w-md mx-auto">
      <div onClick={(e) => e.stopPropagation()} className="bg-white w-full rounded-t-3xl p-6 animate-slide-up">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-gray-900">입찰하기</h2>
          <button
            onClick={handleClose}
            className="w-8 h-8 flex items-center justify-center hover:bg-gray-100 rounded-full transition-colors"
          >
            <X className="w-6 h-6 text-gray-500" />
          </button>
        </div>

        {isHighestBidder ? (
          <div className="py-8 text-center space-y-4">
            <div className="w-16 h-16 bg-[#54738C]/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-2xl">🏆</span>
            </div>
            <h3 className="text-lg font-bold text-gray-900">현재 최고 입찰자입니다!</h3>
            <p className="text-gray-500">
              이미 가장 높은 가격으로 입찰하셨습니다.<br />
              다른 참가자가 더 높은 가격을 제시할 때까지 기다려주세요.
            </p>
            <div className="pt-4">
              <p className="text-sm text-gray-400">현재 입찰가</p>
              <p className="text-2xl font-bold text-[#54738C]">{currentPrice.toLocaleString()}원</p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                입찰 금액
              </label>
              <div className="relative">
                <input
                  type="number"
                  value={bidAmount}
                  onChange={(e) => handleAmountChange(e.target.value)}
                  placeholder="입찰 금액을 입력하세요"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  className={`w-full px-4 py-3 pr-12 border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#54738C] focus:border-transparent [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${bidError ? "border-red-500" : "border-gray-300"
                    }`}
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500">
                  원
                </span>
              </div>
              {bidError && <p className="text-red-500 text-sm mt-2">{bidError}</p>}
              <p className="text-gray-500 text-sm mt-2">
                현재가: {currentPrice.toLocaleString()}원
              </p>
            </div>

            {/* 빠른 증가 버튼 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                빠른 증가
              </label>
              <div className="grid grid-cols-4 gap-2">
                {[100, 1000, 5000, 10000].map((amount) => (
                  <button
                    key={amount}
                    type="button"
                    onClick={() => handleQuickIncrease(amount)}
                    className="py-2.5 px-2 bg-[#F4F7F8] hover:bg-[#54738C]/10 text-gray-700 rounded-xl text-xs font-medium transition-colors"
                  >
                    +{amount.toLocaleString()}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={handleSubmit}
              className="w-full py-3.5 bg-[#54738C] text-white rounded-xl font-bold hover:bg-[#435c70] transition-colors"
            >
              입찰하기
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
