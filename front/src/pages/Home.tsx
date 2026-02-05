import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router";
import { Clock } from "lucide-react";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import { searchPublicClothesApi } from "@/api/clothes";
import { getStylesApi } from "@/api/metadata";
import type { StyleOrBodyTypeResponse } from "@/types/metadata";
import FloatingChatButton from "@/components/FloatingChatButton";
import { getLocalDate } from "@/utils/dateUtils";
import { useHomeDiscoverController } from "@/hooks/useHomeDiscoverController";
import { AiRecommendResultSheet } from "@/components/ai-recommend/AiRecommendResultSheet";
import heroImage from "@/assets/hero.png";

import casualImg from "@/assets/style/casual.jpg";
import streetImg from "@/assets/style/street.jpg";
import minimalImg from "@/assets/style/minimal.jpg";
import girlishImg from "@/assets/style/girlish.jpg";
import sportyImg from "@/assets/style/sporty.jpg";
import romanticImg from "@/assets/style/romantic.jpg";
import classicImg from "@/assets/style/classic.jpg";
import chicImg from "@/assets/style/chic.jpg";
import workwearImg from "@/assets/style/workwear.jpg";
import cityboyImg from "@/assets/style/cityboy.jpg";
import gorpcoreImg from "@/assets/style/gorpcore.jpg";
import retroImg from "@/assets/style/retro.jpg";
import preppyImg from "@/assets/style/preppy.jpg";
import resortImg from "@/assets/style/resort.jpg";
import ethnicImg from "@/assets/style/ethnic.jpg";

const STYLE_IMAGES: Record<string, string> = {
    "캐주얼": casualImg,
    "스트릿": streetImg,
    "미니멀": minimalImg,
    "걸리시": girlishImg,
    "스포티": sportyImg,
    "로맨틱": romanticImg,
    "클래식": classicImg,
    "시크": chicImg,
    "워크웨어": workwearImg,
    "시티보이": cityboyImg,
    "고프코어": gorpcoreImg,
    "레트로": retroImg,
    "프레피": preppyImg,
    "리조트": resortImg,
    "에스닉": ethnicImg,
};

interface StyleWithImage extends StyleOrBodyTypeResponse {
    image: string;
}

export default function Home() {
    const navigate = useNavigate();
    const aiController = useHomeDiscoverController(); // AI Discover Controller
    const [newProducts, setNewProducts] = useState<any[]>([]);
    const [deadlineProducts, setDeadlineProducts] = useState<any[]>([]);
    const [styleList, setStyleList] = useState<StyleWithImage[]>([]);
    const [currentStylePage, setCurrentStylePage] = useState(0);
    const [now, setNow] = useState(Date.now()); // For live timer

    // Derived values
    const totalStylePages = Math.ceil(styleList.length / 5) || 1;

    // Refs
    const styleScrollRef = useRef<HTMLDivElement>(null);
    const newItemsRow1Ref = useRef<HTMLDivElement>(null);
    const newItemsRow2Ref = useRef<HTMLDivElement>(null);

    // Drag Interaction handlers
    const isDraggingRef = useRef(false);
    const startXRef = useRef(0);
    const scrollLeftRef = useRef(0);
    const dragDistanceRef = useRef(0);

    const handleMouseDown = (e: React.MouseEvent<HTMLDivElement, MouseEvent>) => {
        const slider = e.currentTarget;
        isDraggingRef.current = true;
        startXRef.current = e.pageX - slider.offsetLeft;
        scrollLeftRef.current = slider.scrollLeft;
        dragDistanceRef.current = 0;
        slider.style.cursor = 'grabbing';
        slider.style.userSelect = 'none';
        // Pause auto-rotation if needed? 
        // For simplicity, we just allow dragging.
    };

    const handleMouseMove = (e: React.MouseEvent<HTMLDivElement, MouseEvent>) => {
        if (!isDraggingRef.current) return;
        const slider = e.currentTarget;
        e.preventDefault();
        const x = e.pageX - slider.offsetLeft;
        const walk = (x - startXRef.current) * 2;
        dragDistanceRef.current = Math.abs(x - startXRef.current);
        slider.scrollLeft = scrollLeftRef.current - walk;
    };

    const handleMouseUp = (e: React.MouseEvent<HTMLDivElement, MouseEvent>) => {
        isDraggingRef.current = false;
        e.currentTarget.style.cursor = 'grab';
        e.currentTarget.style.removeProperty('user-select');
    };

    const handleMouseLeave = (e: React.MouseEvent<HTMLDivElement, MouseEvent>) => {
        isDraggingRef.current = false;
        e.currentTarget.style.cursor = 'grab';
        e.currentTarget.style.removeProperty('user-select');
    };

    // Live Timer Tick
    useEffect(() => {
        const interval = setInterval(() => {
            setNow(Date.now());
        }, 1000);
        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        let mounted = true;
        (async () => {
            try {
                // Fetch products (Newest & Deadline)
                const [newProductsRes, deadlineProductsRes, stylesRes] = await Promise.all([
                    searchPublicClothesApi({ page: 0, limit: 20, sort: "LATEST" }),
                    searchPublicClothesApi({ page: 0, limit: 10, sort: "DEADLINE" }),
                    getStylesApi()
                ]);

                if (!mounted) return;

                // Process New Products - Duplicate for seamless infinite scroll
                const newContent = newProductsRes?.items ?? [];
                const processedProducts = Array.isArray(newContent) ? newContent.map((it: any) => ({ ...it, id: String(it.clothesId) })) : [];
                // Duplicate the array for infinite scroll
                setNewProducts([...processedProducts, ...processedProducts]);

                // Process Deadline Products
                const deadlineContent = deadlineProductsRes?.items ?? [];
                setDeadlineProducts(Array.isArray(deadlineContent) ? deadlineContent.map((it: any) => ({ ...it, id: String(it.clothesId) })) : []);

                // Process Styles - Only show styles defined in STYLE_IMAGES
                const validStyles = stylesRes
                    .filter((s: StyleOrBodyTypeResponse) => STYLE_IMAGES[s.name])
                    .map((s: StyleOrBodyTypeResponse) => ({
                        ...s,
                        image: STYLE_IMAGES[s.name]
                    }));
                setStyleList(validStyles as any);
            } catch (err) {
                console.error('Failed to load home data', err);
            }
        })();
        return () => { mounted = false; };
    }, []);



    // Auto-snap for style categories (5 items at a time)
    useEffect(() => {
        if (totalStylePages <= 1) return;

        const intervalId = setInterval(() => {
            setCurrentStylePage((prev) => (prev + 1) % totalStylePages);
        }, 8000);

        return () => clearInterval(intervalId);
    }, [totalStylePages]);

    // Scroll to the current style page
    useEffect(() => {
        const scrollContainer = styleScrollRef.current;
        if (!scrollContainer) return;

        const scrollWidth = scrollContainer.scrollWidth;
        const targetScroll = (scrollWidth / totalStylePages) * currentStylePage;

        scrollContainer.scrollTo({
            left: targetScroll,
            behavior: 'smooth'
        });
    }, [currentStylePage]);

    // Auto-scroll for new items (both rows) - Infinite loop
    useEffect(() => {
        const row1Container = newItemsRow1Ref.current;
        const row2Container = newItemsRow2Ref.current;
        if (!row1Container || !row2Container || newProducts.length === 0) return;

        let scrollPosition = 0;
        const scrollSpeed = 0.3; // pixels per frame
        let lastTime = Date.now();
        let animationId: number;

        const autoScroll = () => {
            const now = Date.now();
            const deltaTime = now - lastTime;
            lastTime = now;

            if (row1Container && row2Container) {
                const maxScroll = row1Container.scrollWidth - row1Container.clientWidth;
                const halfScroll = maxScroll / 2;

                if (maxScroll <= 0) {
                    animationId = requestAnimationFrame(autoScroll);
                    return;
                }

                // Delta time 기반 스크롤 (프레임 율 독립적)
                scrollPosition += scrollSpeed * (deltaTime / 16.67); // 16.67ms = 60fps 기준

                if (scrollPosition >= halfScroll) {
                    scrollPosition = 0;
                }

                row1Container.scrollLeft = scrollPosition;
                row2Container.scrollLeft = scrollPosition;
            }
            animationId = requestAnimationFrame(autoScroll);
        };

        animationId = requestAnimationFrame(autoScroll);

        return () => cancelAnimationFrame(animationId);
    }, [newProducts]);

    const getRemainingTime = (auctionEndAt: string) => {
        if (!auctionEndAt) return "";

        const end = getLocalDate(auctionEndAt).getTime();
        // Use 'now' state to trigger re-renders
        const diff = Math.max(0, Math.floor((end - now) / 1000));

        if (diff <= 0) return "마감";

        const hours = Math.floor(diff / 3600);
        const minutes = Math.floor((diff % 3600) / 60);
        const seconds = diff % 60;

        return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
    };

    return (
        <div className="min-h-screen bg-gradient-to-b from-white to-[#F4F7F8]/30 max-w-md mx-auto pb-20">
            {/* Header */}
            <Header title="RE:FIT" showLogo={true} />

            {/* Main Content */}
            <div className="pt-[60px]">
                {/* Hero Banner Section - Figma Design */}
                <div className="px-[24px] py-[16px] m-[0px]">
                    <div className="relative bg-[#f4f7f8] rounded-2xl overflow-hidden aspect-[2.44/1] shadow-sm">
                        {/* Background Images */}
                        <div className="absolute inset-0 pointer-events-none">
                            <img
                                alt=""
                                className="absolute max-w-none object-cover size-full"
                                src={heroImage}
                            />
                        </div>

                        {/* Text Content - Centered container with left-aligned text */}
                        <div className="absolute inset-0 flex items-center justify-start pl-5">
                            <div className="flex flex-col items-start gap-3">
                                <h2 className="text-[24px] font-bold text-black leading-tight">AI가 제안하는 스트릿 핏</h2>
                                <p className="text-[14px] font-light text-black tracking-wide">
                                    단 한사람을 위한 맞춤 스타일
                                </p>
                                <button
                                    onClick={aiController.openModal}
                                    className="bg-bluegray-500 text-white px-[24px] py-[8px] rounded-md text-sm font-medium hover:bg-bluegray-600/90 transition-colors text-[12px] shadow-sm cursor-pointer z-10"
                                >
                                    자세히 보기
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Shop by Category */}
                <div className="p-[24px] px-[24px] py-[16px] bg-white">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-[20px] font-semibold text-[#11181c]">스타일 별로 모아보기</h3>
                        <div className="flex gap-1">
                            {[...Array(totalStylePages)].map((_, i) => (
                                <div
                                    key={i}
                                    className={`h-1.5 rounded-full transition-all duration-300 ${i === currentStylePage
                                        ? 'w-6 bg-[#54738C]'
                                        : 'w-1.5 bg-gray-300'
                                        }`}
                                />
                            ))}
                        </div>
                    </div>
                    <div
                        ref={styleScrollRef}
                        className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide cursor-grab active:cursor-grabbing"
                        onMouseDown={handleMouseDown}
                        onMouseMove={handleMouseMove}
                        onMouseUp={handleMouseUp}
                        onMouseLeave={handleMouseLeave}
                    >
                        {styleList.map((style) => (
                            <button
                                key={style.id}
                                onClick={(e) => {
                                    if (dragDistanceRef.current < 5) {
                                        navigate(`/marketplace?style=${style.name}`);
                                    } else {
                                        e.preventDefault();
                                    }
                                }}
                                className="flex flex-col items-center flex-shrink-0 group"
                            >
                                <div className="relative w-16 h-16 rounded-full mb-2 bg-gray-100">
                                    {/* Gradient border on hover */}
                                    <div className="absolute inset-0 rounded-full border-2 border-transparent bg-gradient-to-br from-[#54738C]/20 to-[#2281B9]/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                                    {/* Border circle */}
                                    <div className="absolute inset-0 rounded-full border border-gray-200 group-hover:border-[#54738C]/30 transition-colors"></div>
                                    {/* Image */}
                                    <div className="absolute inset-[2px] rounded-full overflow-hidden">
                                        <img
                                            src={style.image}
                                            alt={style.name}
                                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                                        />
                                    </div>
                                </div>
                                <span className="text-xs text-gray-700 group-hover:text-[#54738C] transition-colors font-medium">{style.name}</span>
                            </button>
                        ))}
                    </div>
                </div>

                {/* 마감 임박 경매 */}
                <div className="px-6 py-6 ">
                    <div className="mb-5 flex items-center gap-2">
                        <div className="w-1 h-5 bg-gradient-to-b from-[#F57F7A] to-[#F57F7A]/50 rounded-full"></div>
                        <h3 className="text-[20px] font-semibold text-[#11181c]">마감 임박 경매</h3>
                        <div className="ml-auto flex items-center gap-1 bg-[#F57F7A]/10 px-3 py-1 rounded-full">
                            <div className="w-1.5 h-1.5 bg-[#F57F7A] rounded-full animate-pulse"></div>
                            <span className="text-xs font-medium text-[#F57F7A]">LIVE</span>
                        </div>
                    </div>
                    <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide -mx-6 px-6">
                        {deadlineProducts.map((product: any) => (
                            <div
                                key={product.clothesId}
                                onClick={() => navigate(`/product/${product.clothesId}`)}
                                className="flex-shrink-0 w-[140px] bg-white rounded-xl overflow-hidden cursor-pointer shadow-md hover:shadow-xl transition-all duration-300 hover:-translate-y-1 border border-gray-100"
                            >
                                {/* Product Image */}
                                <div className="relative w-full aspect-square bg-white">
                                    <img
                                        src={product.imageUrl}
                                        alt={product.productName || "Product"}
                                        className="w-full h-full object-cover"
                                    />
                                    <div className="absolute top-2 left-2 bg-gradient-to-br from-[#F57F7A] to-[#F57F7A]/80 text-white px-2 py-1 rounded-md text-[10px] font-bold shadow-lg backdrop-blur-sm flex items-center gap-1">
                                        <Clock className="w-3 h-3" />
                                        {getRemainingTime(product.auctionEndAt)}
                                    </div>
                                </div>
                                {/* Product Info */}
                                <div className="p-3 bg-gradient-to-b from-white to-gray-50">
                                    <p className="text-xs text-gray-500 mb-1 truncate">{product.productName || ""}</p>
                                    <p className="text-xs font-bold text-[#54738C]">
                                        입찰가: {(product.currentBid || product.minimumBid || product.price || 0).toLocaleString()}원
                                    </p>
                                    <div className="flex items-center gap-1 mt-1">
                                        <div className="w-1 h-1 bg-[#F57F7A] rounded-full"></div>
                                        <p className="text-[10px] text-gray-400">{product.bidCount || 0}회 입찰중</p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* 새로 올라온 RE:FIT 아이템 */}
                <div className="px-6 py-6 bg-white">
                    <div className="mb-5 flex items-center gap-2">
                        <div className="w-1 h-5 bg-gradient-to-b from-[#2281B9] to-[#2281B9]/50 rounded-full"></div>
                        <h3 className="text-[20px] font-semibold text-[#11181c]">새로 올라온 RE:FIT 아이템</h3>
                        <div className="ml-auto">
                            <span className="text-xs text-gray-400 font-medium">NEW</span>
                        </div>
                    </div>

                    {/* First Row */}
                    <div
                        ref={newItemsRow1Ref}
                        className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide -mx-6 px-6 mb-4"
                    >
                        {newProducts.slice(0, 10).map((product: any, index: number) => (
                            <div
                                key={`row1-${product.clothesId}-${index}`}
                                onClick={() => navigate(`/product/${product.clothesId}`)}
                                className="flex-shrink-0 w-[140px] bg-white rounded-lg overflow-hidden cursor-pointer shadow-sm hover:shadow-md transition-shadow border border-gray-100"
                            >
                                {/* Product Image - Fixed 1:1 Ratio */}
                                <div className="relative w-[140px] h-[140px] bg-gray-50">
                                    <img
                                        src={product.imageUrl}
                                        alt={product.productName || "Product"}
                                        className="absolute inset-0 w-full h-full object-cover"
                                    />
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Second Row - Zigzag offset */}
                    <div
                        ref={newItemsRow2Ref}
                        className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide -mx-6 px-6 pl-[88px]"
                    >
                        {newProducts.slice(10, 20).map((product: any, index: number) => (
                            <div
                                key={`row2-${product.clothesId}-${index}`}
                                onClick={() => navigate(`/product/${product.clothesId}`)}
                                className="flex-shrink-0 w-[140px] bg-white rounded-lg overflow-hidden cursor-pointer shadow-sm hover:shadow-md transition-shadow border border-gray-100"
                            >
                                {/* Product Image - Fixed 1:1 Ratio */}
                                <div className="relative w-[140px] h-[140px] bg-gray-50">
                                    <img
                                        src={product.imageUrl}
                                        alt={product.productName || "Product"}
                                        className="absolute inset-0 w-full h-full object-cover"
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Bottom Navigation */}
            <BottomNav currentPage="home" />

            {/* AI Recommend Modal (Home Discover) */}
            <AiRecommendResultSheet
                isOpen={aiController.isModalOpen}
                onClose={aiController.onClose}
                snaps={aiController.snaps}
                selectedSnapId={aiController.selectedSnapId}
                onSnapSelect={aiController.onSnapSelect}
                isLoadingSnaps={aiController.isLoadingSnaps}
                snapsError={aiController.snapsError}
                onRetrySnaps={aiController.onRetrySnaps}
                used={aiController.used}
                isLoadingUsed={aiController.isLoadingUsed}
                usedStatus={aiController.usedStatus}
                usedError={aiController.usedError}
                onPinClick={aiController.onPinClick}
                isSelected={aiController.isSelected}
                selectedCount={aiController.selectedCount}
                onStartVirtualFitting={aiController.onStartVirtualFitting}
                onClothesClick={(clothesId) => navigate(`/product/${clothesId}`)}
            />

            {/* Floating Chat Button */}
            <FloatingChatButton />

            <style>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
        </div>
    );
}