import React, { useRef, useState } from 'react';
// @ts-ignore
import imageCompression from 'browser-image-compression';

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

        try {
            setIsLoading(true);

            const options = {
                maxSizeMB: 1, // Compress to ~1MB
                maxWidthOrHeight: 1920,
                useWebWorker: true,
            };

            const compressedFile = await imageCompression(file, options);

            // Create a new File object to ensure proper name/type if lost during compression
            const finalFile = new File([compressedFile], file.name, {
                type: compressedFile.type,
            });

            const reader = new FileReader();
            reader.readAsDataURL(finalFile);
            reader.onloadend = () => {
                onImageSelected(finalFile, reader.result as string);
                setIsLoading(false);
            };

            // Reset input value to allow selecting same file again
            event.target.value = '';

        } catch (error) {
            console.error('Image compression error:', error);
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
                accept=".png, .jpg, .jpeg, .heic"
                capture="environment"
                className="hidden"
                ref={cameraInputRef}
                onChange={handleFileChange}
            />
            <input
                type="file"
                accept=".png, .jpg, .jpeg, .heic"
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
