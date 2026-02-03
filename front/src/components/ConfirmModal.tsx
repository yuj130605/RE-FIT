import { X } from "lucide-react";
import { Button } from "@/components/button";

interface ConfirmModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title?: string;
    message: React.ReactNode;
    confirmLabel?: string;
    cancelLabel?: string;
    variant?: "primary" | "danger";
}

export default function ConfirmModal({
    isOpen,
    onClose,
    onConfirm,
    title = "확인",
    message,
    confirmLabel = "확인",
    cancelLabel = "취소",
    variant = "primary"
}: ConfirmModalProps) {
    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 bg-black/60 z-[100] flex items-center justify-center p-6 backdrop-blur-sm animate-in fade-in duration-200"
            onClick={onClose}
        >
            <div
                className="bg-white w-full max-w-xs rounded-3xl overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-bold text-gray-900">{title}</h3>
                        <button
                            onClick={onClose}
                            className="p-1 hover:bg-gray-100 rounded-full transition-colors"
                        >
                            <X className="w-5 h-5 text-gray-400" />
                        </button>
                    </div>

                    <div className="text-gray-600 text-sm leading-relaxed mb-8">
                        {message}
                    </div>

                    <div className="flex gap-2">
                        <Button
                            variant="secondary"
                            size="md"
                            className="flex-1 rounded-2xl"
                            onClick={onClose}
                        >
                            {cancelLabel}
                        </Button>
                        <Button
                            variant={variant === "danger" ? "danger" : "primary"}
                            size="md"
                            className="flex-1 rounded-2xl"
                            onClick={() => {
                                onConfirm();
                                onClose();
                            }}
                        >
                            {confirmLabel}
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}
