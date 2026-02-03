import React from 'react';
import useIsMobile from '@/hooks/useIsMobile';

interface ImageActionSheetProps {
    open: boolean;
    onClose: () => void;
    onSelectCamera: () => void;
    onSelectGallery: () => void;
}

const ImageActionSheet: React.FC<ImageActionSheetProps> = ({
    open,
    onClose,
    onSelectCamera,
    onSelectGallery,
}) => {
    const isMobile = useIsMobile();

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 transition-opacity" onClick={onClose}>
            <div
                className="w-full max-w-md bg-white rounded-t-2xl p-4 animate-slide-up"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex flex-col gap-3">
                    {/* 모바일에서만 사진 촬영 버튼 표시 */}
                    {isMobile && (
                        <button
                            onClick={() => {
                                onSelectCamera();
                                onClose();
                            }}
                            className="w-full py-4 text-center text-lg font-medium text-blue-600 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors"
                        >
                            사진 촬영
                        </button>
                    )}

                    <button
                        onClick={() => {
                            onSelectGallery();
                            onClose();
                        }}
                        className="w-full py-4 text-center text-lg font-medium text-blue-600 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors"
                    >
                        앨범에서 선택
                    </button>

                    <button
                        onClick={onClose}
                        className="w-full py-4 text-center text-lg font-semibold text-red-500 bg-white rounded-xl border border-gray-100 mt-2 hover:bg-gray-50 transition-colors"
                    >
                        취소
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ImageActionSheet;
