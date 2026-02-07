import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router";
import { Clock, ChevronRight } from "lucide-react";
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
    const deadlineItemsRef = useRef<HTMLDivElement>(null);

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

                // Process New Products
                const newContent = newProductsRes?.items ?? [];
                setNewProducts(Array.isArray(newContent) ? newContent.map((it: any) => ({ ...it, id: String(it.clothesId) })) : []);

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
                {/* Hero Banner Section - Simplified for better spacing */}
                <div className="px-6 py-4">
                    <div className="relative bg-[#f4f7f8] rounded-2xl overflow-hidden aspect-[2.5/1] shadow-sm border border-gray-100">
                        {/* Background Image */}
                        <div className="absolute inset-0 pointer-events-none">
                            <img
                                alt=""
                                className="absolute max-w-none object-cover size-full"
                                src={heroImage}
                            />
                        </div>

                        {/* Subtle Gradient for readability */}
                        <div className="absolute inset-0 bg-gradient-to-r from-white/80 via-white/40 to-transparent z-[1]" />

                        {/* Text Content - Focused on spacing */}
                        <div className="absolute inset-0 flex items-center pl-8 z-[2]">
                            <div className="flex flex-col items-start gap-1.5">
                                <h2 className="text-[19px] font-bold text-gray-900 leading-tight tracking-tight">
                                    그 코디 그대로,<br />
                                    RE:FIT 유저들의 옷장 매칭
                                </h2>
                                <p className="text-[12px] font-medium text-gray-600 mb-2">
                                    스냅 속 스타일을 그대로 찾아보세요
                                </p>
                                <button
                                    onClick={aiController.openModal}
                                    className="bg-gray-900 text-white px-5 py-2 rounded-full text-[12px] font-bold shadow-sm active:scale-95 transition-transform"
                                >
                                    지금 결과 보기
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
                <div className="px-6 py-6 relative group">
                    <div className="mb-5 flex items-center gap-2">
                        <div className="w-1 h-5 bg-gradient-to-b from-[#F57F7A] to-[#F57F7A]/50 rounded-full"></div>
                        <h3 className="text-[20px] font-semibold text-[#11181c]">마감 임박 경매</h3>
                        <div className="ml-auto flex items-center gap-1 bg-[#F57F7A]/10 px-3 py-1 rounded-full">
                            <div className="w-1.5 h-1.5 bg-[#F57F7A] rounded-full animate-pulse"></div>
                            <span className="text-xs font-medium text-[#F57F7A]">LIVE</span>
                        </div>
                    </div>

                    {/* Navigation Arrows for Web */}
                    <div className="hidden md:block">
                        <button
                            onClick={() => {
                                if (deadlineItemsRef.current) {
                                    deadlineItemsRef.current.scrollBy({ left: -300, behavior: 'smooth' });
                                }
                            }}
                            className="absolute left-2 top-1/2 z-10 p-2 bg-white/90 rounded-full shadow-lg border border-gray-100 hover:bg-gray-50 transition-all opacity-0 group-hover:opacity-100"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>
                        </button>
                        <button
                            onClick={() => {
                                if (deadlineItemsRef.current) {
                                    deadlineItemsRef.current.scrollBy({ left: 300, behavior: 'smooth' });
                                }
                            }}
                            className="absolute right-2 top-1/2 z-10 p-2 bg-white/90 rounded-full shadow-lg border border-gray-100 hover:bg-gray-50 transition-all opacity-0 group-hover:opacity-100"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6" /></svg>
                        </button>
                    </div>

                    <div 
                        ref={deadlineItemsRef}
                        className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide -mx-6 px-6"
                    >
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
                <div className="px-6 py-6 bg-white relative group">
                    <div className="mb-5 flex items-center gap-2">
                        <div className="w-1 h-5 bg-gradient-to-b from-[#2281B9] to-[#2281B9]/50 rounded-full"></div>
                        <h3 className="text-[20px] font-semibold text-[#11181c]">새로 올라온 RE:FIT 아이템</h3>
                        <div className="ml-auto">
                            <span className="text-xs text-gray-400 font-medium">NEW</span>
                        </div>
                    </div>

                    {/* Navigation Arrows for Web */}
                    <div className="hidden md:block">
                        <button
                            onClick={() => {
                                if (newItemsRow1Ref.current) {
                                    newItemsRow1Ref.current.scrollBy({ left: -300, behavior: 'smooth' });
                                }
                            }}
                            className="absolute left-2 top-1/2 z-10 p-2 bg-white/90 rounded-full shadow-lg border border-gray-100 hover:bg-gray-50 transition-all opacity-0 group-hover:opacity-100"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>
                        </button>
                        <button
                            onClick={() => {
                                if (newItemsRow1Ref.current) {
                                    newItemsRow1Ref.current.scrollBy({ left: 300, behavior: 'smooth' });
                                }
                            }}
                            className="absolute right-2 top-1/2 z-10 p-2 bg-white/90 rounded-full shadow-lg border border-gray-100 hover:bg-gray-50 transition-all opacity-0 group-hover:opacity-100"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6" /></svg>
                        </button>
                    </div>

                    {/* Scrollable Row */}
                    <div
                        ref={newItemsRow1Ref}
                        className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide -mx-6 px-6 snap-x snap-mandatory"
                    >
                        {newProducts.map((product: any, index: number) => (
                            <div
                                key={`new-${product.clothesId}-${index}`}
                                onClick={() => navigate(`/product/${product.clothesId}`)}
                                className="flex-shrink-0 w-[140px] bg-white rounded-xl overflow-hidden cursor-pointer shadow-sm hover:shadow-md transition-all hover:-translate-y-1 border border-gray-100 snap-start"
                            >
                                {/* Product Image */}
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
                title="RE:FIT으로 완성하는 코디"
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