import { X, Bell } from "lucide-react";
import type { PurchaseRequestDto } from "@/types/purchase";

interface OffersListModalProps {
  isOpen: boolean;
  onClose: () => void;
  offers: PurchaseRequestDto[];
  onAccept: (requestId: number, price: number) => void;
  onReject: (requestId: number) => void;
}

export default function OffersListModal({ isOpen, onClose, offers, onAccept, onReject }: OffersListModalProps) {
  if (!isOpen) return null;

  return (
    <div onClick={onClose} className="fixed inset-0 bg-black/50 z-50 flex items-end max-w-md mx-auto">
      <div onClick={(e) => e.stopPropagation()} className="bg-white w-full rounded-t-3xl p-6 max-h-[80vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-gray-900">구매 요청 내역</h2>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center hover:bg-gray-100 rounded-full">
            <X className="w-6 h-6 text-gray-500" />
          </button>
        </div>

        <div className="space-y-4">
          {offers.length > 0 ? (
            offers.map(req => (
              <div key={req.requestId} className="border border-gray-200 rounded-2xl p-4">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <p className="font-semibold text-gray-900 mb-1">{req.offererNickname}</p>
                    <p className="text-lg font-bold text-[#54738C]">₩{req.offerPrice.toLocaleString()}</p>
                  </div>
                  <div className="text-xs text-gray-400">{req.createdAt}</div>
                </div>
                {req.message && (
                  <p className="text-sm text-gray-600 mb-3 p-3 bg-gray-50 rounded-lg">{req.message}</p>
                )}
                <div className="flex gap-2">
                  <button onClick={() => onReject(req.requestId)} className="flex-1 py-2 border border-gray-300 text-gray-700 rounded-xl text-sm font-medium">
                    거절
                  </button>
                  <button onClick={() => onAccept(req.requestId, req.offerPrice)} className="flex-1 py-2 bg-[#54738C] text-white rounded-xl text-sm font-medium">
                    수락
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="flex flex-col items-center justify-center py-12">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-3">
                <Bell className="w-8 h-8 text-gray-400" />
              </div>
              <p className="text-gray-500 text-center">아직 구매 요청이 없습니다</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
