import { formatPrice } from "@/utils/price";
import { X } from "lucide-react";

interface RequestActionModalProps {
    isOpen: boolean;
    onClose: () => void;
    request: {
        clothesName?: string;
        offerPrice: number;
        offererNickname: string;
        clothesImageUrl?: string;
    };
    onReject: () => void;
    onAcceptFixed: () => void;
    onAcceptAuction: () => void;
}

export default function RequestActionModal({
    isOpen,
    onClose,
    request,
    onReject,
    onAcceptFixed,
    onAcceptAuction,
}: RequestActionModalProps) {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl w-full max-w-sm overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b border-gray-100">
                    <h2 className="text-lg font-bold text-gray-900">구매요청 처리</h2>
                    <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-full">
                        <X className="w-5 h-5 text-gray-500" />
                    </button>
                </div>

                {/* Content */}
                <div className="p-5">
                    <div className="flex items-center gap-4 mb-6">
                        <div className="w-16 h-16 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0 border border-gray-200">
                            {request.clothesImageUrl ? (
                                <img
                                    src={request.clothesImageUrl}
                                    alt={request.clothesName}
                                    className="w-full h-full object-cover"
                                />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center text-xs text-gray-400">
                                    Image
                                </div>
                            )}
                        </div>
                        <div className="flex-1 min-w-0">
                            <h3 className="text-sm font-medium text-gray-900 truncate">
                                {request.clothesName || "의류 정보"}
                            </h3>
                            <p className="text-base font-bold text-gray-900 mt-1">
                                {formatPrice(request.offerPrice)}원
                            </p>
                            <p className="text-xs text-gray-500 mt-0.5">
                                제안자: {request.offererNickname}
                            </p>
                        </div>
                    </div>

                    <div className="space-y-3">
                        <button
                            onClick={onAcceptFixed}
                            className="w-full py-3.5 bg-[#54738C] text-white rounded-xl font-bold hover:bg-[#435c70] transition-colors"
                        >
                            요청 수락 (즉시거래)
                        </button>
                        <button
                            onClick={onAcceptAuction}
                            className="w-full py-3.5 bg-white border border-[#54738C] text-[#54738C] rounded-xl font-bold hover:bg-[#54738C]/5 transition-colors"
                        >
                            요청 수락 (경매)
                        </button>
                        <button
                            onClick={onReject}
                            className="w-full py-3.5 bg-red-50 text-red-600 rounded-xl font-bold hover:bg-red-100 transition-colors"
                        >
                            요청 거절
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
