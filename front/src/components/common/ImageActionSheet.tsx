import React from 'react';
import { Camera, Image, X } from 'lucide-react';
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
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm" onClick={onClose}>
            <div
                className="w-full max-w-md bg-white rounded-t-3xl p-5 pb-8 animate-slide-up shadow-2xl"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Handle Bar */}
                <div className="w-10 h-1 bg-gray-300 rounded-full mx-auto mb-5" />

                <h3 className="text-base font-bold text-gray-900 mb-4 text-center">이미지 선택</h3>

                <div className="flex flex-col gap-2">
                    {/* 모바일에서만 사진 촬영 버튼 표시 */}
                    {isMobile && (
                        <button
                            onClick={() => {
                                onSelectCamera();
                                onClose();
                            }}
                            className="flex items-center gap-3 w-full py-3.5 px-4 text-left text-[15px] font-medium text-gray-900 bg-gray-50 rounded-xl active:bg-gray-100 transition-colors"
                        >
                            <div className="w-10 h-10 rounded-full bg-[#54738C]/10 flex items-center justify-center">
                                <Camera size={20} className="text-[#54738C]" />
                            </div>
                            사진 촬영
                        </button>
                    )}

                    <button
                        onClick={() => {
                            onSelectGallery();
                            onClose();
                        }}
                        className="flex items-center gap-3 w-full py-3.5 px-4 text-left text-[15px] font-medium text-gray-900 bg-gray-50 rounded-xl active:bg-gray-100 transition-colors"
                    >
                        <div className="w-10 h-10 rounded-full bg-[#54738C]/10 flex items-center justify-center">
                            <Image size={20} className="text-[#54738C]" />
                        </div>
                        앨범에서 선택
                    </button>

                    <button
                        onClick={onClose}
                        className="w-full py-3.5 mt-2 text-center text-[15px] font-bold text-gray-500 bg-gray-100 rounded-xl active:bg-gray-200 transition-colors"
                    >
                        취소
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ImageActionSheet;
