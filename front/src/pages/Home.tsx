import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import { searchPublicClothesApi } from "@/api/clothes";
import { getStylesApi } from "@/api/metadata";
import type { StyleOrBodyTypeResponse } from "@/types/metadata";
import { Heart } from "lucide-react";
import FloatingChatButton from "@/components/FloatingChatButton";
import { getLocalDate } from "@/utils/dateUtils";

const STYLE_IMAGES: Record<string, string> = {
    "캐주얼": "https://images.unsplash.com/photo-1523398002811-999ca8dec234?w=200&h=200&fit=crop",
    "스트릿": "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=200&h=200&fit=crop",
    "미니멀": "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=200&h=200&fit=crop",
    "스포티": "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=200&h=200&fit=crop",
    "클래식": "https://images.unsplash.com/photo-1490367532201-b9bc1dc483f6?w=200&h=200&fit=crop",
    "로맨틱": "https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?w=200&h=200&fit=crop",
    "시크": "https://images.unsplash.com/photo-1496747611176-843222e1e57c?w=200&h=200&fit=crop",
    "엘레강스": "https://images.unsplash.com/photo-1764179690227-af049306cd20?w=200&h=200&fit=crop",
    "기본": "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=200&h=200&fit=crop"
};

interface StyleWithImage extends StyleOrBodyTypeResponse {
    image: string;
}

export default function Home() {
    const navigate = useNavigate();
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
                    searchPublicClothesApi({ page: 0, limit: 12, sort: "LATEST" }),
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

                // Process Styles
                setStyleList(stylesRes.map((s: StyleOrBodyTypeResponse) => ({
                    ...s,
                    image: STYLE_IMAGES[s.name] || STYLE_IMAGES["기본"]
                })) as any);
            } catch (err) {
                console.error('Failed to load home data', err);
            }
        })();
        return () => { mounted = false; };
    }, []);



    // Auto-snap for style categories (5 items at a time)
    useEffect(() => {
        const intervalId = setInterval(() => {
            setCurrentStylePage((prev) => (prev + 1) % totalStylePages);
        }, 8000); // Change every 4 seconds

        return () => clearInterval(intervalId);
    }, []);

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

    // Auto-scroll for new items (both rows)
    useEffect(() => {
        const row1Container = newItemsRow1Ref.current;
        const row2Container = newItemsRow2Ref.current;
        if (!row1Container || !row2Container) return;

        let scrollPosition = 0;
        const scrollSpeed = 0.3; // pixels per frame (slower than style categories)
        const maxScroll = row1Container.scrollWidth - row1Container.clientWidth;

        const autoScroll = () => {
            if (row1Container && row2Container) {
                scrollPosition += scrollSpeed;

                // Reset to start when reaching the end
                if (scrollPosition >= maxScroll) {
                    scrollPosition = 0;
                }

                row1Container.scrollLeft = scrollPosition;
                row2Container.scrollLeft = scrollPosition;
            }
        };

        const intervalId = setInterval(autoScroll, 30);

        return () => clearInterval(intervalId);
    }, []);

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
                                src="https://blog.kakaocdn.net/dna/bqYBgs/dJMcadOjgJY/AAAAAAAAAAAAAAAAAAAAAONg4sE3hXIx5WKeYbfARfaa0l_LA-XXj_is0N-oA-u-/img.png?credential=yqXZFxpELC7KVnFOS48ylbz2pIh7yKj8&expires=1769871599&allow_ip=&allow_referer=&signature=%2B0Q66Kx4D1VwCTFCACLgziQxSKY%3D"
                            />
                        </div>

                        {/* Text Content - Centered container with left-aligned text */}
                        <div className="absolute inset-0 flex items-center justify-start pl-5">
                            <div className="flex flex-col items-start gap-3">
                                <h2 className="text-[24px] font-bold text-black leading-tight">AI가 제안하는 스트릿 핏</h2>
                                <p className="text-[14px] font-light text-black tracking-wide">
                                    단 한사람을 위한 맞춤 스타일
                                </p>
                                <button className="bg-bluegray-500 text-white px-[24px] py-[8px] rounded-md text-sm font-medium hover:bg-bluegray-600/90 transition-colors text-[12px] shadow-sm">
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
                        className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide"
                    >
                        {styleList.map((style) => (
                            <button
                                key={style.id}
                                onClick={() => navigate(`/marketplace?style=${style.name}`)}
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
                                    {/* Timer Badge */}
                                    <div className="absolute top-2 left-2 bg-gradient-to-br from-[#F57F7A] to-[#F57F7A]/80 text-white px-2 py-1 rounded-md text-[10px] font-bold shadow-lg backdrop-blur-sm">
                                        {getRemainingTime(product.auctionEndAt)}
                                    </div>
                                    {/* Heart Icon */}
                                    <button className="absolute top-2 right-2 w-7 h-7 bg-white/95 rounded-full flex items-center justify-center shadow-sm backdrop-blur-sm hover:scale-110 transition-transform">
                                        <Heart className="w-3.5 h-3.5 text-gray-600" />
                                    </button>
                                </div>
                                {/* Product Info */}
                                <div className="p-3 bg-gradient-to-b from-white to-gray-50">
                                    <p className="text-xs text-gray-500 mb-1 truncate">{product.productName || ""}</p>
                                    <p className="text-sm font-bold text-[#54738C]">
                                        ₩{(product.currentBid || product.minimumBid || product.price || 0).toLocaleString()}
                                    </p>
                                    <div className="flex items-center gap-1 mt-1">
                                        <div className="w-1 h-1 bg-[#F57F7A] rounded-full"></div>
                                        <p className="text-[10px] text-gray-400">{product.bidCount || 0}명 입찰중</p>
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
                        {newProducts.slice(0, 6).map((product: any) => (
                            <div
                                key={product.clothesId}
                                onClick={() => navigate(`/product/${product.clothesId}`)}
                                className="flex-shrink-0 w-[140px] bg-white rounded-lg overflow-hidden cursor-pointer flex flex-col border border-gray-100"
                            >
                                {/* Product Image */}
                                <div className="relative w-full aspect-square bg-white">
                                    <img
                                        src={product.imageUrl}
                                        alt={product.productName || "Product"}
                                        className="w-full h-full object-cover"
                                    />
                                    {/* Heart Icon */}
                                    <button className="absolute top-2 right-2 w-8 h-8 bg-white/90 rounded-full flex items-center justify-center">
                                        <Heart className="w-4 h-4 text-gray-600" />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Second Row - Zigzag offset */}
                    <div
                        ref={newItemsRow2Ref}
                        className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide -mx-6 px-6 pl-[88px]"
                    >
                        {newProducts.slice(6, 12).map((product: any) => (
                            <div
                                key={product.clothesId}
                                onClick={() => navigate(`/product/${product.clothesId}`)}
                                className="flex-shrink-0 w-[140px] bg-white rounded-lg overflow-hidden cursor-pointer flex flex-col shadow-sm border border-gray-100"
                            >
                                {/* Product Image */}
                                <div className="relative w-full aspect-square bg-white">
                                    <img
                                        src={product.imageUrl}
                                        alt={product.productName || "Product"}
                                        className="w-full h-full object-cover"
                                    />
                                    {/* Heart Icon */}
                                    <button className="absolute top-2 right-2 w-8 h-8 bg-white/90 rounded-full flex items-center justify-center">
                                        <Heart className="w-4 h-4 text-gray-600" />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Bottom Navigation */}
            <BottomNav currentPage="home" />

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