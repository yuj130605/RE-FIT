import React, { useRef, useState } from 'react';
// @ts-ignore

interface UseImagePickerReturn {
    isLoading: boolean;
    selectCamera: () => void;
    selectGallery: () => void;
    // This input element needs to be rendered in the component
    renderInputs: () => React.ReactElement; // explicit type
}

interface UseImagePickerProps {
    onImageSelected: (file: File, previewUrl: string) => void;
    onError?: (error: any) => void;
}

export const useImagePicker = ({ onImageSelected, onError }: UseImagePickerProps): UseImagePickerReturn => {
    const [isLoading, setIsLoading] = useState(false);
    const cameraInputRef = useRef<HTMLInputElement>(null);
    const galleryInputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        // 파일 형식 제한
        // image/jpeg, image/png, image/webp 만 허용
        const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
        if (!ALLOWED_TYPES.includes(file.type)) {
            alert("이미지는 JPG, PNG, WEBP 형식만 업로드할 수 있습니다.");
            event.target.value = '';
            return;
        }

        // 파일 용량 제한 (10MB)
        const MAX_FILE_SIZE = 10 * 1024 * 1024;
        if (file.size > MAX_FILE_SIZE) {
            alert("이미지 크기는 10MB 이하만 업로드할 수 있습니다.");
            event.target.value = '';
            return;
        }

        try {
            setIsLoading(true);

            // 모바일 호환성을 위해 압축 없이 원본 파일 사용
            // 백엔드에서 압축 처리
            const reader = new FileReader();

            reader.onerror = () => {
                setIsLoading(false);
                if (onError) onError(new Error('파일을 읽을 수 없습니다.'));
                else alert('파일을 읽을 수 없습니다.');
            };

            reader.onloadend = () => {
                if (reader.result) {
                    onImageSelected(file, reader.result as string);
                } else {
                    if (onError) onError(new Error('이미지 데이터를 읽을 수 없습니다.'));
                    else alert('이미지 데이터를 읽을 수 없습니다.');
                }
                setIsLoading(false);
            };

            reader.readAsDataURL(file);

            event.target.value = '';

        } catch (error) {
            setIsLoading(false);
            if (onError) onError(error);
            else alert('이미지 처리 중 오류가 발생했습니다.');

            event.target.value = '';
        }
    };

    const selectCamera = () => {
        cameraInputRef.current?.click();
    };

    const selectGallery = () => {
        galleryInputRef.current?.click();
    };

    const renderInputs = () => (
        <>
            <input
                type="file"
                accept="image/jpeg, image/png, image/webp"
                capture="environment"
                className="hidden"
                ref={cameraInputRef}
                onChange={handleFileChange}
            />
            <input
                type="file"
                accept="image/jpeg, image/png, image/webp"
                className="hidden"
                ref={galleryInputRef}
                onChange={handleFileChange}
            />
        </>
    );

    return {
        isLoading,
        selectCamera,
        selectGallery,
        renderInputs,
    };
};

export default useImagePicker;
