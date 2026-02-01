import { useState } from "react";
import { X } from "lucide-react";

interface OfferModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (price: number) => void;
}

export default function OfferModal({
  isOpen,
  onClose,
  onSubmit,
}: OfferModalProps) {
  const [offerPrice, setOfferPrice] = useState("");

  if (!isOpen) return null;

  const handleClose = () => {
    onClose();
    setOfferPrice("");
  };

  const handlePriceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/[^0-9]/g, "");
    if (value === "") {
      setOfferPrice("");
      return;
    }
    const numValue = parseInt(value);
    setOfferPrice(numValue.toLocaleString());
  };

  const handleSubmit = () => {
    const priceValue = parseInt(offerPrice.replace(/,/g, ""));
    if (isNaN(priceValue) || priceValue <= 0) {
      alert("올바른 가격을 입력해주세요");
      return;
    }

    onSubmit(priceValue);
    handleClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-end max-w-md mx-auto">
      <div className="bg-white w-full rounded-t-3xl p-6 animate-slide-up">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-gray-900">구매 요청 보내기</h2>
          <button
            onClick={handleClose}
            className="w-8 h-8 flex items-center justify-center hover:bg-gray-100 rounded-full transition-colors"
          >
            <X className="w-6 h-6 text-gray-500" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              제안 가격
            </label>
            <div className="relative">
              <input
                type="text"
                value={offerPrice}
                onChange={handlePriceChange}
                placeholder="희망 가격을 입력하세요"
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#54738C] focus:border-transparent"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500">
                원
              </span>
            </div>
          </div>

          <button
            onClick={handleSubmit}
            className="w-full py-3.5 bg-[#54738C] text-white rounded-xl font-bold hover:bg-[#435c70] transition-colors"
          >
            제안 보내기
          </button>
        </div>
      </div>
    </div>
  );
}
