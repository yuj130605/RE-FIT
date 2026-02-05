import React, { useRef, useState } from 'react';

/**
 * Canvas API를 사용한 이미지 처리
 * 1. 먼저 2000px 이하로 리사이즈 (속도 개선)
 * 2. WebP quality 1.0로 변환 (무손실 수준)
 * 3. 10MB 초과 시 추가 리사이즈
 * @param file 원본 이미지 파일
 * @param maxSizeMB 최대 파일 크기 (기본: 10MB)
 * @returns 처리된 Blob과 DataURL
 */
const processImage = (
    file: File,
    maxSizeMB = 10
): Promise<{ blob: Blob; dataUrl: string }> => {
    return new Promise((resolve, reject) => {
        const img = new Image();
        const objectUrl = URL.createObjectURL(file);
        const originalSizeMB = file.size / 1024 / 1024;

        console.log(`원본 이미지: ${file.name}, 크기: ${originalSizeMB.toFixed(2)}MB`);

        img.onload = () => {
            URL.revokeObjectURL(objectUrl);
            console.log(`이미지 해상도: ${img.width}x${img.height}px`);

            // 초기 리사이즈: 2000px 이하로 (속도 개선)
            const MAX_INITIAL_SIZE = 2000;
            let initialWidth = img.width;
            let initialHeight = img.height;

            if (initialWidth > MAX_INITIAL_SIZE || initialHeight > MAX_INITIAL_SIZE) {
                const ratio = Math.min(MAX_INITIAL_SIZE / initialWidth, MAX_INITIAL_SIZE / initialHeight);
                initialWidth = Math.floor(initialWidth * ratio);
                initialHeight = Math.floor(initialHeight * ratio);
                console.log(`초기 리사이즈: ${initialWidth}x${initialHeight}px`);
            }

            const processWithSize = (targetWidth: number, targetHeight: number) => {
                try {
                    const canvas = document.createElement('canvas');
                    canvas.width = targetWidth;
                    canvas.height = targetHeight;
                    const ctx = canvas.getContext('2d');

                    if (!ctx) {
                        reject(new Error('Canvas context를 가져올 수 없습니다.'));
                        return;
                    }

                    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

                    // WebP quality 1.0 (무손실 수준)
                    canvas.toBlob(
                        (blob) => {
                            if (blob) {
                                const fileSizeMB = blob.size / 1024 / 1024;
                                
                                // 10MB 이하면 성공
                                if (fileSizeMB <= maxSizeMB) {
                                    const compressionRatio = ((1 - fileSizeMB / originalSizeMB) * 100).toFixed(1);
                                    console.log(`압축 완료: ${fileSizeMB.toFixed(2)}MB (${compressionRatio}% 감소), 해상도: ${targetWidth}x${targetHeight}px`);
                                    
                                    const reader = new FileReader();
                                    reader.onloadend = () => {
                                        resolve({ blob, dataUrl: reader.result as string });
                                    };
                                    reader.onerror = () => reject(new Error('이미지를 읽을 수 없습니다.'));
                                    reader.readAsDataURL(blob);
                                } else {
                                    // 10MB 초과 시 80% 크기로 리사이즈 재시도
                                    const newWidth = Math.floor(targetWidth * 0.8);
                                    const newHeight = Math.floor(targetHeight * 0.8);
                                    console.log(`파일 크기 ${fileSizeMB.toFixed(2)}MB 초과, 리사이즈 재시도: ${newWidth}x${newHeight}px`);
                                    processWithSize(newWidth, newHeight);
                                }
                            } else {
                                reject(new Error('이미지 변환에 실패했습니다.'));
                            }
                        },
                        'image/webp',
                        1.0  // 무손실 수준
                    );
                } catch (error) {
                    reject(error);
                }
            };

            // 초기 리사이즈된 크기로 시작
            processWithSize(initialWidth, initialHeight);
        };

        img.onerror = () => {
            URL.revokeObjectURL(objectUrl);
            reject(new Error('이미지를 불러올 수 없습니다.'));
        };

        img.src = objectUrl;
    });
};

interface UseImagePickerReturn {
    isLoading: boolean;
    selectCamera: () => void;
    selectGallery: () => void;
    renderInputs: () => React.ReactElement;
}

interface UseImagePickerProps {
    onImageSelected: (file: File, previewUrl: string) => void;
    onError?: (error: any) => void;
}

export const useImagePicker = ({ onImageSelected, onError }: UseImagePickerProps): UseImagePickerReturn => {
    const cameraInputRef = useRef<HTMLInputElement>(null);
    const galleryInputRef = useRef<HTMLInputElement>(null);
    const [isLoading, setIsLoading] = useState(false);

    const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        // 파일 형식 검증
        const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];
        if (!ALLOWED_TYPES.includes(file.type)) {
            console.error('파일 형식 오류:', file.type);
            alert('지원하지 않는 파일 형식입니다. jpg, png, webp, heic, heif 파일만 업로드 가능합니다.');
            event.target.value = '';
            return;
        }

        // 원본 파일 크기 검증 (50MB)
        const MAX_ORIGINAL_SIZE_MB = 50;
        const fileSizeMB = file.size / 1024 / 1024;
        if (fileSizeMB > MAX_ORIGINAL_SIZE_MB) {
            console.error('파일 크기 초과:', `${fileSizeMB.toFixed(2)}MB > ${MAX_ORIGINAL_SIZE_MB}MB`);
            alert('파일 크기가 50MB를 초과합니다.');
            event.target.value = '';
            return;
        }

        try {
            setIsLoading(true);

            // 이미지 처리 (압축 후 10MB 초과 시 자동 리사이즈)
            const { blob, dataUrl } = await processImage(file);

            // File 객체 생성 (원본 파일명 유지)
            const processedFile = new File([blob], file.name, {
                type: 'image/webp',
                lastModified: Date.now(),
            });

            onImageSelected(processedFile, dataUrl);
            event.target.value = '';

        } catch (error) {
            console.error('이미지 처리 오류:', error);
            alert('이미지를 불러오는데 실패했습니다.');
            event.target.value = '';
        } finally {
            setIsLoading(false);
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
                accept="image/jpeg, image/png, image/webp, image/heic, image/heif"
                capture="environment"
                className="hidden"
                ref={cameraInputRef}
                onChange={handleFileChange}
            />
            <input
                type="file"
                accept="image/jpeg, image/png, image/webp, image/heic, image/heif"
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
