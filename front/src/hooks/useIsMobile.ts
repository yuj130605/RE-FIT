import { useState, useEffect } from 'react';

/**
 * Hook to detect if the current device is a mobile device
 * Uses User Agent detection
 */
export const useIsMobile = (): boolean => {
    const [isMobile, setIsMobile] = useState(false);

    useEffect(() => {
        const checkIsMobile = () => {
            const userAgent = navigator.userAgent || navigator.vendor || (window as any).opera;
            const mobileRegex = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i;
            setIsMobile(mobileRegex.test(userAgent));
        };

        checkIsMobile();
    }, []);

    return isMobile;
};

export default useIsMobile;
