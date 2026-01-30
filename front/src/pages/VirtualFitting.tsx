import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router";
import { ChevronLeft, Plus, X, Search, MessageCircle, Pin } from "lucide-react";
import { DndProvider, useDrag, useDrop } from "react-dnd";
import { HTML5Backend } from "react-dnd-html5-backend";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import { getProducts } from "@/api/productApi";
import { getUserProfileApi } from "@/api/userApi";
import type { UserProfile } from "@/types/userTypes";
import type { Product } from "@/data/mockProducts";
import avatarImage from "@/assets/avater.png";

type BodyPart = "head" | "top" | "bottom" | "shoes" | null;

type FilterTab = "myCloset" | "wishlist" | "all";

const CATEGORY_MAP: Record<Exclude<BodyPart, null>, { label: string; majorCategory: string }> = {
  head: { label: "모자", majorCategory: "모자" },
  top: { label: "상의", majorCategory: "상의" },
  bottom: { label: "하의", majorCategory: "하의" },
  shoes: { label: "신발", majorCategory: "신발" },
};

// Mock 찜한 상품 ID 리스트 (실제로는 API에서 가져와야 함)
const MOCK_WISHLIST_IDS = ["1", "3", "5", "7", "hat1", "shoes2"];

// Mock 옷 데이터
const MOCK_CLOTHES: Product[] = [
  // 상의
  {
    id: "1",
    productName: "오버핏 후드 티셔츠",
    price: 45000,
    thumnail: "https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=400",
    majorCategory: "상의",
    subCategory: "후드티",
    is_private: 0,
    userId: 1,
    createdAt: "2024-01-20T10:00:00",
    images: [],
    size: "F",
    purchasePrice: 0,
    purchasedAt: "",
    wishlistCount: 0,
    styles: [],
    description: "",
    currentBid: 0,
    minimumBid: 0,
    bidCount: 0,
    auctionEndAt: "",
    is_bidding: 0,
  },
  {
    id: "2",
    productName: "코튼 라운드 티셔츠",
    price: 29000,
    thumnail: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400",
    majorCategory: "상의",
    subCategory: "티셔츠",
    is_private: 0,
    userId: 2,
    createdAt: "2024-01-19T10:00:00",
    images: [],
    size: "F",
    purchasePrice: 0,
    purchasedAt: "",
    wishlistCount: 0,
    styles: [],
    description: "",
    currentBid: 0,
    minimumBid: 0,
    bidCount: 0,
    auctionEndAt: "",
    is_bidding: 0,
  },
  {
    id: "3",
    productName: "스트라이프 셔츠",
    price: 52000,
    thumnail: "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=400",
    majorCategory: "상의",
    subCategory: "셔츠",
    is_private: 0,
    userId: 3,
    createdAt: "2024-01-18T10:00:00",
    images: [],
    size: "F",
    purchasePrice: 0,
    purchasedAt: "",
    wishlistCount: 0,
    styles: [],
    description: "",
    currentBid: 0,
    minimumBid: 0,
    bidCount: 0,
    auctionEndAt: "",
    is_bidding: 0,
  },
  {
    id: "4",
    productName: "내 옷장 맨투맨",
    price: 38000,
    thumnail: "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=400",
    majorCategory: "상의",
    subCategory: "맨투맨",
    is_private: 1,
    userId: 1,
    createdAt: "2024-01-17T10:00:00",
    images: [],
    size: "F",
    purchasePrice: 0,
    purchasedAt: "",
    wishlistCount: 0,
    styles: [],
    description: "",
    currentBid: 0,
    minimumBid: 0,
    bidCount: 0,
    auctionEndAt: "",
    is_bidding: 0,
  },
  {
    id: "5",
    productName: "슬림핏 데님 셔츠",
    price: 64000,
    thumnail: "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=400",
    majorCategory: "상의",
    subCategory: "셔츠",
    is_private: 0,
    userId: 4,
    createdAt: "2024-01-16T10:00:00",
    images: [],
    size: "F",
    purchasePrice: 0,
    purchasedAt: "",
    wishlistCount: 0,
    styles: [],
    description: "",
    currentBid: 0,
    minimumBid: 0,
    bidCount: 0,
    auctionEndAt: "",
    is_bidding: 0,
  },
  {
    id: "6",
    productName: "내 옷장 크롭 티셔츠",
    price: 25000,
    thumnail: "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=400",
    majorCategory: "상의",
    subCategory: "티셔츠",
    is_private: 1,
    userId: 1,
    createdAt: "2024-01-15T10:00:00",
    images: [],
    size: "F",
    purchasePrice: 0,
    purchasedAt: "",
    wishlistCount: 0,
    styles: [],
    description: "",
    currentBid: 0,
    minimumBid: 0,
    bidCount: 0,
    auctionEndAt: "",
    is_bidding: 0,
  },
  {
    id: "7",
    productName: "반팔 린넨 셔츠",
    price: 48000,
    thumnail: "https://images.unsplash.com/photo-1622445275576-721325763afe?w=400",
    majorCategory: "상의",
    subCategory: "셔츠",
    is_private: 0,
    userId: 5,
    createdAt: "2024-01-14T10:00:00",
    images: [],
    size: "F",
    purchasePrice: 0,
    purchasedAt: "",
    wishlistCount: 0,
    styles: [],
    description: "",
    currentBid: 0,
    minimumBid: 0,
    bidCount: 0,
    auctionEndAt: "",
    is_bidding: 0,
  },
  {
    id: "8",
    productName: "베이직 흰 티셔츠",
    price: 19000,
    thumnail: "https://images.unsplash.com/photo-1622470953794-aa9c70b0fb9d?w=400",
    majorCategory: "상의",
    subCategory: "티셔츠",
    is_private: 0,
    userId: 6,
    createdAt: "2024-01-13T10:00:00",
    images: [],
    size: "F",
    purchasePrice: 0,
    purchasedAt: "",
    wishlistCount: 0,
    styles: [],
    description: "",
    currentBid: 0,
    minimumBid: 0,
    bidCount: 0,
    auctionEndAt: "",
    is_bidding: 0,
  },

  // 하의
  {
    id: "bottom1",
    productName: "클래식 데님 청바지",
    price: 89000,
    thumnail: "https://images.unsplash.com/photo-1589226849736-8d0e0c78e869?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=400",
    majorCategory: "하의",
    subCategory: "청바지",
    is_private: 0,
    userId: 2,
    createdAt: "2024-01-12T10:00:00",
    images: [],
    size: "F",
    purchasePrice: 0,
    purchasedAt: "",
    wishlistCount: 0,
    styles: [],
    description: "",
    currentBid: 0,
    minimumBid: 0,
    bidCount: 0,
    auctionEndAt: "",
    is_bidding: 0,
  },
  {
    id: "bottom2",
    productName: "카고 팬츠",
    price: 75000,
    thumnail: "https://images.unsplash.com/photo-1649850874075-49e014357b9d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=400",
    majorCategory: "하의",
    subCategory: "팬츠",
    is_private: 0,
    userId: 3,
    createdAt: "2024-01-11T10:00:00",
    images: [],
    size: "F",
    purchasePrice: 0,
    purchasedAt: "",
    wishlistCount: 0,
    styles: [],
    description: "",
    currentBid: 0,
    minimumBid: 0,
    bidCount: 0,
    auctionEndAt: "",
    is_bidding: 0,
  },
  {
    id: "bottom3",
    productName: "슬랙스 정장 바지",
    price: 95000,
    thumnail: "https://images.unsplash.com/photo-1611937669166-be4e0503b115?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=400",
    majorCategory: "하의",
    subCategory: "슬랙스",
    is_private: 0,
    userId: 4,
    createdAt: "2024-01-10T10:00:00",
    images: [],
    size: "F",
    purchasePrice: 0,
    purchasedAt: "",
    wishlistCount: 0,
    styles: [],
    description: "",
    currentBid: 0,
    minimumBid: 0,
    bidCount: 0,
    auctionEndAt: "",
    is_bidding: 0,
  },
  {
    id: "bottom4",
    productName: "내 옷장 블랙 청바지",
    price: 79000,
    thumnail: "https://images.unsplash.com/photo-1589226849736-8d0e0c78e869?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=400",
    majorCategory: "하의",
    subCategory: "청바지",
    is_private: 1,
    userId: 1,
    createdAt: "2024-01-09T10:00:00",
    images: [],
    size: "F",
    purchasePrice: 0,
    purchasedAt: "",
    wishlistCount: 0,
    styles: [],
    description: "",
    currentBid: 0,
    minimumBid: 0,
    bidCount: 0,
    auctionEndAt: "",
    is_bidding: 0,
  },

  // 신발
  {
    id: "shoes1",
    productName: "화이트 스니커즈",
    price: 120000,
    thumnail: "https://images.unsplash.com/photo-1578314921455-34dd4626b38d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=400",
    majorCategory: "신발",
    subCategory: "스니커즈",
    is_private: 0,
    userId: 2,
    createdAt: "2024-01-08T10:00:00",
    images: [],
    size: "F",
    purchasePrice: 0,
    purchasedAt: "",
    wishlistCount: 0,
    styles: [],
    description: "",
    currentBid: 0,
    minimumBid: 0,
    bidCount: 0,
    auctionEndAt: "",
    is_bidding: 0,
  },
  {
    id: "shoes2",
    productName: "블랙 부츠",
    price: 180000,
    thumnail: "https://images.unsplash.com/photo-1769038946405-c1f89366a8de?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=400",
    majorCategory: "신발",
    subCategory: "부츠",
    is_private: 0,
    userId: 3,
    createdAt: "2024-01-07T10:00:00",
    images: [],
    size: "F",
    purchasePrice: 0,
    purchasedAt: "",
    wishlistCount: 0,
    styles: [],
    description: "",
    currentBid: 0,
    minimumBid: 0,
    bidCount: 0,
    auctionEndAt: "",
    is_bidding: 0,
  },
  {
    id: "shoes3",
    productName: "러닝 스니커즈",
    price: 95000,
    thumnail: "https://images.unsplash.com/photo-1695459468644-717c8ae17eed?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=400",
    majorCategory: "신발",
    subCategory: "스니커즈",
    is_private: 0,
    userId: 4,
    createdAt: "2024-01-06T10:00:00",
    images: [],
    size: "F",
    purchasePrice: 0,
    purchasedAt: "",
    wishlistCount: 0,
    styles: [],
    description: "",
    currentBid: 0,
    minimumBid: 0,
    bidCount: 0,
    auctionEndAt: "",
    is_bidding: 0,
  },
  {
    id: "shoes4",
    productName: "레더 로퍼",
    price: 145000,
    thumnail: "https://images.unsplash.com/photo-1616406432452-07bc5938759d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=400",
    majorCategory: "신발",
    subCategory: "로퍼",
    is_private: 0,
    userId: 5,
    createdAt: "2024-01-05T10:00:00",
    images: [],
    size: "F",
    purchasePrice: 0,
    purchasedAt: "",
    wishlistCount: 0,
    styles: [],
    description: "",
    currentBid: 0,
    minimumBid: 0,
    bidCount: 0,
    auctionEndAt: "",
    is_bidding: 0,
  },
  {
    id: "shoes5",
    productName: "내 옷장 운동화",
    price: 85000,
    thumnail: "https://images.unsplash.com/photo-1695459468644-717c8ae17eed?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=400",
    majorCategory: "신발",
    subCategory: "스니커즈",
    is_private: 1,
    userId: 1,
    createdAt: "2024-01-04T10:00:00",
    images: [],
    size: "F",
    purchasePrice: 0,
    purchasedAt: "",
    wishlistCount: 0,
    styles: [],
    description: "",
    currentBid: 0,
    minimumBid: 0,
    bidCount: 0,
    auctionEndAt: "",
    is_bidding: 0,
  },

  // 모자
  {
    id: "hat1",
    productName: "베이스볼 캡",
    price: 35000,
    thumnail: "https://images.unsplash.com/photo-1720534490358-bc2ad29d51d5?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=400",
    majorCategory: "모자",
    subCategory: "캡모자",
    is_private: 0,
    userId: 2,
    createdAt: "2024-01-03T10:00:00",
    images: [],
    size: "F",
    purchasePrice: 0,
    purchasedAt: "",
    wishlistCount: 0,
    styles: [],
    description: "",
    currentBid: 0,
    minimumBid: 0,
    bidCount: 0,
    auctionEndAt: "",
    is_bidding: 0,
  },
  {
    id: "hat2",
    productName: "니트 비니",
    price: 28000,
    thumnail: "https://images.unsplash.com/photo-1648483092137-6e63796c8b06?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=400",
    majorCategory: "모자",
    subCategory: "비니",
    is_private: 0,
    userId: 3,
    createdAt: "2024-01-02T10:00:00",
    images: [],
    size: "F",
    purchasePrice: 0,
    purchasedAt: "",
    wishlistCount: 0,
    styles: [],
    description: "",
    currentBid: 0,
    minimumBid: 0,
    bidCount: 0,
    auctionEndAt: "",
    is_bidding: 0,
  },
  {
    id: "hat3",
    productName: "버킷햇",
    price: 32000,
    thumnail: "https://images.unsplash.com/photo-1679324351719-f23312611c50?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=400",
    majorCategory: "모자",
    subCategory: "버킷햇",
    is_private: 0,
    userId: 4,
    createdAt: "2024-01-01T10:00:00",
    images: [],
    size: "F",
    purchasePrice: 0,
    purchasedAt: "",
    wishlistCount: 0,
    styles: [],
    description: "",
    currentBid: 0,
    minimumBid: 0,
    bidCount: 0,
    auctionEndAt: "",
    is_bidding: 0,
  },
  {
    id: "hat4",
    productName: "내 옷장 검정 캡",
    price: 30000,
    thumnail: "https://images.unsplash.com/photo-1720534490358-bc2ad29d51d5?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=400",
    majorCategory: "모자",
    subCategory: "캡모자",
    is_private: 1,
    userId: 1,
    createdAt: "2023-12-31T10:00:00",
    images: [],
    size: "F",
    purchasePrice: 0,
    purchasedAt: "",
    wishlistCount: 0,
    styles: [],
    description: "",
    currentBid: 0,
    minimumBid: 0,
    bidCount: 0,
    auctionEndAt: "",
    is_bidding: 0,
  },
];

export default function VirtualFitting() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedPart, setSelectedPart] = useState<BodyPart>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState(false);
  const [activeTab, setActiveTab] = useState<FilterTab>("all");
  const [selectedClothes, setSelectedClothes] = useState<Record<Exclude<BodyPart, null>, Product | null>>({
    head: null,
    top: null,
    bottom: null,
    shoes: null,
  });

  // 핀 고정 상태
  const [pinnedCategories, setPinnedCategories] = useState<Set<Exclude<BodyPart, null>>>(new Set());

  useEffect(() => {
    const loadProfile = async () => {
      try {
        // Mock user ID - 실제로는 로그인된 사용자 ID 사용
        const userProfile = await getUserProfileApi(1);
        setProfile(userProfile);
      } catch (error) {
        // API 실패 시 mock 데이터 사용 (개발 환경에서 정상 동작)
        setProfile({
          userId: 1,
          email: "user@example.com",
          nickname: "사용자",
          avatarUrl: "",
          gender: "M",
          height: 175,
          weight: 70,
          bodyTypeId: 1,
          bodyTypeName: "보통",
          createdAt: new Date().toISOString(),
        });
      } finally {
        setIsLoading(false);
      }
    };

    loadProfile();
  }, []);

  const handlePartClick = async (part: BodyPart) => {
    if (!part) return;

    setSelectedPart(part);
    setIsLoadingProducts(true);

    try {
      // 전체 상품 불러오기
      const productList = await getProducts({});
      setProducts(productList);
    } catch (error) {
      // API 실패 시 목업 데이터 사용
      setProducts(MOCK_CLOTHES);
    } finally {
      setIsLoadingProducts(false);
    }
  };

  const closeModal = () => {
    setSelectedPart(null);
    setProducts([]);
    setActiveTab("all");
  };

  // 핀 고정 토글
  const togglePin = (category: Exclude<BodyPart, null>) => {
    setPinnedCategories(prev => {
      const newSet = new Set(prev);
      if (newSet.has(category)) {
        newSet.delete(category);
      } else {
        newSet.add(category);
      }
      return newSet;
    });
  };

  // AI 조합 추천 (핀 고정된 카테고리 제외하고 랜덤으로 변경)
  const handleAIRecommendation = () => {
    const allProducts = MOCK_CLOTHES;
    const newClothes = { ...selectedClothes };

    // 각 카테고리별로 핀이 없으면 랜덤 선택
    const categories: Array<Exclude<BodyPart, null>> = ["head", "top", "bottom", "shoes"];

    categories.forEach(category => {
      if (!pinnedCategories.has(category)) {
        const categoryProducts = allProducts.filter(
          p => p.majorCategory === CATEGORY_MAP[category].majorCategory && p.is_private === 0
        );
        if (categoryProducts.length > 0) {
          const randomProduct = categoryProducts[Math.floor(Math.random() * categoryProducts.length)];
          newClothes[category] = randomProduct;
        }
      }
    });

    setSelectedClothes(newClothes);
  };

  // 필터링된 상품 목록 계산
  const filteredProducts = products.filter(product => {
    if (activeTab === "myCloset") {
      return product.is_private === 1; // 내 옷장
    } else if (activeTab === "wishlist") {
      return MOCK_WISHLIST_IDS.includes(product.id); // 찜한 상품
    }
    return true; // 전체
  });

  return (
    <div className="min-h-screen bg-white max-w-md mx-auto pb-20">
      {/* Header */}
      <Header title="RE:FIT" showLogo={true} />

      {/* Main Content */}
      <div className="pt-[60px]">
        <div className="px-[24px] py-[11px] pt-[16px] pr-[24px] pb-[8px] pl-[24px]">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">가상 피팅</h1>
          <p className="text-sm text-gray-500">AI로 나에게 어울리는 코디를 확인하세요</p>
        </div>

        {/* Avatar Display Area */}
        <div className="px-6 pb-8">
          <div className="relative flex flex-col items-center justify-center">
            {/* Avatar Image with Clickable Regions */}
            <div className="relative mb-4">
              {/* Avatar Image */}
              <img
                src={profile?.avatarUrl || avatarImage}
                alt="User Avatar"
                className="w-[240px] h-[600px] object-cover object-top rounded-2xl"
                style={{ objectPosition: 'center top' }}
              />

              {/* Overlayed Clothes */}
              {/* Head (모자) */}
              {selectedClothes.head && (
                <div className="absolute top-4 left-1/2 transform -translate-x-1/2 w-[100px] h-[100px]">
                  <img
                    src={selectedClothes.head.thumnail}
                    alt={selectedClothes.head.productName}
                    className="w-full h-full object-contain mix-blend-multiply"
                  />
                  <button
                    onClick={() => setSelectedClothes(prev => ({ ...prev, head: null }))}
                    className="absolute -top-2 -right-2 w-6 h-6 bg-black/70 rounded-full flex items-center justify-center hover:bg-black transition-colors"
                  >
                    <X className="w-4 h-4 text-white" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      togglePin("head");
                    }}
                    className={`absolute -top-2 -left-2 w-6 h-6 rounded-full flex items-center justify-center transition-colors ${pinnedCategories.has("head")
                      ? "bg-[#F57F7A]"
                      : "bg-white/90 hover:bg-white"
                      }`}
                  >
                    <Pin className={`w-3.5 h-3.5 ${pinnedCategories.has("head") ? "text-white fill-white" : "text-gray-600"}`} />
                  </button>
                </div>
              )}

              {/* Top (상의) */}
              {selectedClothes.top && (
                <div className="absolute top-[120px] left-1/2 transform -translate-x-1/2 w-[180px] h-[200px]">
                  <img
                    src={selectedClothes.top.thumnail}
                    alt={selectedClothes.top.productName}
                    className="w-full h-full object-contain mix-blend-multiply"
                  />
                  <button
                    onClick={() => setSelectedClothes(prev => ({ ...prev, top: null }))}
                    className="absolute -top-2 -right-2 w-6 h-6 bg-black/70 rounded-full flex items-center justify-center hover:bg-black transition-colors"
                  >
                    <X className="w-4 h-4 text-white" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      togglePin("top");
                    }}
                    className={`absolute -top-2 -left-2 w-6 h-6 rounded-full flex items-center justify-center transition-colors ${pinnedCategories.has("top")
                      ? "bg-[#F57F7A]"
                      : "bg-white/90 hover:bg-white"
                      }`}
                  >
                    <Pin className={`w-3.5 h-3.5 ${pinnedCategories.has("top") ? "text-white fill-white" : "text-gray-600"}`} />
                  </button>
                </div>
              )}

              {/* Bottom (하의) */}
              {selectedClothes.bottom && (
                <div className="absolute top-[320px] left-1/2 transform -translate-x-1/2 w-[180px] h-[180px]">
                  <img
                    src={selectedClothes.bottom.thumnail}
                    alt={selectedClothes.bottom.productName}
                    className="w-full h-full object-contain mix-blend-multiply"
                  />
                  <button
                    onClick={() => setSelectedClothes(prev => ({ ...prev, bottom: null }))}
                    className="absolute -top-2 -right-2 w-6 h-6 bg-black/70 rounded-full flex items-center justify-center hover:bg-black transition-colors"
                  >
                    <X className="w-4 h-4 text-white" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      togglePin("bottom");
                    }}
                    className={`absolute -top-2 -left-2 w-6 h-6 rounded-full flex items-center justify-center transition-colors ${pinnedCategories.has("bottom")
                      ? "bg-[#F57F7A]"
                      : "bg-white/90 hover:bg-white"
                      }`}
                  >
                    <Pin className={`w-3.5 h-3.5 ${pinnedCategories.has("bottom") ? "text-white fill-white" : "text-gray-600"}`} />
                  </button>
                </div>
              )}

              {/* Shoes (신발) */}
              {selectedClothes.shoes && (
                <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 w-[120px] h-[100px]">
                  <img
                    src={selectedClothes.shoes.thumnail}
                    alt={selectedClothes.shoes.productName}
                    className="w-full h-full object-contain mix-blend-multiply"
                  />
                  <button
                    onClick={() => setSelectedClothes(prev => ({ ...prev, shoes: null }))}
                    className="absolute -top-2 -right-2 w-6 h-6 bg-black/70 rounded-full flex items-center justify-center hover:bg-black transition-colors"
                  >
                    <X className="w-4 h-4 text-white" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      togglePin("shoes");
                    }}
                    className={`absolute -top-2 -left-2 w-6 h-6 rounded-full flex items-center justify-center transition-colors ${pinnedCategories.has("shoes")
                      ? "bg-[#F57F7A]"
                      : "bg-white/90 hover:bg-white"
                      }`}
                  >
                    <Pin className={`w-3.5 h-3.5 ${pinnedCategories.has("shoes") ? "text-white fill-white" : "text-gray-600"}`} />
                  </button>
                </div>
              )}
            </div>

            {/* Virtual Fitting Button */}
            <div className="flex gap-3 w-full max-w-[320px]">
              <button
                onClick={() => handlePartClick("top")}
                className="flex-1 bg-[#54738C] text-white py-4 rounded-xl text-base font-bold hover:bg-[#54738C]/90 transition-colors"
              >
                가상피팅 해보기
              </button>
              <button
                onClick={handleAIRecommendation}
                className="flex-1 bg-[#2281B9] text-white py-4 rounded-xl text-base font-bold hover:bg-[#2281B9]/90 transition-colors"
              >
                AI 조합 추천
              </button>
            </div>
          </div>
        </div>

        {/* Product Selection Modal */}
        {selectedPart && (
          <div className="fixed inset-0  bg-opacity-50 flex items-end justify-center z-50 max-w-md mx-auto">
            <div className="bg-bluegray-50 rounded-t-3xl w-full max-h-[70vh] overflow-hidden flex flex-col">
              {/* Modal Header */}
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-[#F4F7F8]">
                <h2 className="text-lg font-semibold text-gray-900">
                  옷 선택
                </h2>
                <button
                  onClick={closeModal}
                  className="w-10 h-10 flex items-center justify-center hover:bg-gray-100 rounded-full transition-colors"
                >
                  <X className="w-5 h-5 text-gray-500" />
                </button>
              </div>

              {/* Filter Tabs */}
              <div className="px-6 py-4 border-b border-gray-100">
                <div className="flex gap-2">
                  <button
                    onClick={() => setActiveTab("all")}
                    className={`flex-1 py-2.5 px-4 rounded-lg text-sm font-semibold transition-colors ${activeTab === "all"
                      ? "bg-[#54738C] text-white"
                      : "bg-white text-gray-600 hover:bg-gray-50"
                      }`}
                  >
                    전체
                  </button>
                  <button
                    onClick={() => setActiveTab("myCloset")}
                    className={`flex-1 py-2.5 px-4 rounded-lg text-sm font-semibold transition-colors ${activeTab === "myCloset"
                      ? "bg-[#54738C] text-white"
                      : "bg-white text-gray-600 hover:bg-gray-50"
                      }`}
                  >
                    내 옷장
                  </button>
                  <button
                    onClick={() => setActiveTab("wishlist")}
                    className={`flex-1 py-2.5 px-4 rounded-lg text-sm font-semibold transition-colors ${activeTab === "wishlist"
                      ? "bg-[#54738C] text-white"
                      : "bg-white text-gray-600 hover:bg-gray-50"
                      }`}
                  >
                    찜
                  </button>
                </div>
              </div>

              {/* Modal Content */}
              <div className="flex-1 overflow-y-auto px-6 py-4 bg-[#F4F7F8]">
                {isLoadingProducts ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="text-center">
                      <div className="w-12 h-12 border-4 border-[#54738C] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                      <p className="text-gray-500">상품을 불러오는 중...</p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {/* 모자 섹션 */}
                    {filteredProducts.filter(p => p.majorCategory === "모자").length > 0 && (
                      <div>
                        <h3 className="text-sm font-semibold text-gray-900 mb-3">모자</h3>
                        <div className="grid grid-cols-3 gap-3">
                          {filteredProducts
                            .filter(p => p.majorCategory === "모자")
                            .map((product) => (
                              <button
                                key={product.id}
                                onClick={() => {
                                  setSelectedClothes(prev => ({
                                    ...prev,
                                    head: product,
                                  }));
                                }}
                                className={`flex flex-col bg-white rounded-lg overflow-hidden border-2 transition-all ${selectedClothes.head?.id === product.id
                                  ? "border-[#54738C] shadow-md"
                                  : "border-gray-100 hover:border-gray-300"
                                  }`}
                              >
                                <img
                                  src={product.thumnail}
                                  alt={product.productName}
                                  className="w-full aspect-square object-cover"
                                />
                              </button>
                            ))}
                        </div>
                      </div>
                    )}

                    {/* 상의 섹션 */}
                    {filteredProducts.filter(p => p.majorCategory === "상의").length > 0 && (
                      <div>
                        <h3 className="text-sm font-semibold text-gray-900 mb-3">상의</h3>
                        <div className="grid grid-cols-3 gap-3">
                          {filteredProducts
                            .filter(p => p.majorCategory === "상의")
                            .map((product) => (
                              <button
                                key={product.id}
                                onClick={() => {
                                  setSelectedClothes(prev => ({
                                    ...prev,
                                    top: product,
                                  }));
                                }}
                                className={`flex flex-col bg-white rounded-lg overflow-hidden border-2 transition-all ${selectedClothes.top?.id === product.id
                                  ? "border-[#54738C] shadow-md"
                                  : "border-gray-100 hover:border-gray-300"
                                  }`}
                              >
                                <img
                                  src={product.thumnail}
                                  alt={product.productName}
                                  className="w-full aspect-square object-cover"
                                />
                              </button>
                            ))}
                        </div>
                      </div>
                    )}

                    {/* 하의 섹션 */}
                    {filteredProducts.filter(p => p.majorCategory === "하의").length > 0 && (
                      <div>
                        <h3 className="text-sm font-semibold text-gray-900 mb-3">하의</h3>
                        <div className="grid grid-cols-3 gap-3">
                          {filteredProducts
                            .filter(p => p.majorCategory === "하의")
                            .map((product) => (
                              <button
                                key={product.id}
                                onClick={() => {
                                  setSelectedClothes(prev => ({
                                    ...prev,
                                    bottom: product,
                                  }));
                                }}
                                className={`flex flex-col bg-white rounded-lg overflow-hidden border-2 transition-all ${selectedClothes.bottom?.id === product.id
                                  ? "border-[#54738C] shadow-md"
                                  : "border-gray-100 hover:border-gray-300"
                                  }`}
                              >
                                <img
                                  src={product.thumnail}
                                  alt={product.productName}
                                  className="w-full aspect-square object-cover"
                                />
                              </button>
                            ))}
                        </div>
                      </div>
                    )}

                    {/* 신발 섹션 */}
                    {filteredProducts.filter(p => p.majorCategory === "신발").length > 0 && (
                      <div>
                        <h3 className="text-sm font-semibold text-gray-900 mb-3">신발</h3>
                        <div className="grid grid-cols-3 gap-3">
                          {filteredProducts
                            .filter(p => p.majorCategory === "신발")
                            .map((product) => (
                              <button
                                key={product.id}
                                onClick={() => {
                                  setSelectedClothes(prev => ({
                                    ...prev,
                                    shoes: product,
                                  }));
                                }}
                                className={`flex flex-col bg-white rounded-lg overflow-hidden border-2 transition-all ${selectedClothes.shoes?.id === product.id
                                  ? "border-[#54738C] shadow-md"
                                  : "border-gray-100 hover:border-gray-300"
                                  }`}
                              >
                                <img
                                  src={product.thumnail}
                                  alt={product.productName}
                                  className="w-full aspect-square object-cover"
                                />
                              </button>
                            ))}
                        </div>
                      </div>
                    )}

                    {filteredProducts.length === 0 && (
                      <div className="flex flex-col items-center justify-center py-12">
                        <p className="text-gray-500 text-sm">상품이 없습니다</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Floating Chat Button */}
      <button
        onClick={() => navigate("/chat")}
        className="fixed bottom-24 right-6 w-14 h-14 bg-[#54738C] rounded-full shadow-lg flex items-center justify-center hover:bg-[#2281B9]/90 transition-colors z-50"
      >
        <MessageCircle className="w-6 h-6 text-white" />
      </button>

      {/* Bottom Navigation */}
      <BottomNav currentPage="virtualFitting" />
    </div>
  );
}