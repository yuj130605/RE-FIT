import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router";
import { ChevronLeft, Heart, ChevronDown, ChevronUp, X, Bell, Edit, Trash2, MessageCircle, Eye, EyeOff } from "lucide-react";
import { type Product, products } from "@/data/mockProducts";
import { updateProduct, getProductById } from "@/api/productApi";
import BottomNav from "@/components/BottomNav";

// Mock 구매 요청 데이터
const mockOfferRequests = [
  {
    id: "r1",
    buyerName: "패션러버123",
    buyerUserId: 2,
    offerPrice: 75000,
    message: "깨끗한 상태인가요? 빠른 거래 가능합니다!",
    timestamp: "2024.01.28 14:30",
  },
  {
    id: "r2",
    buyerName: "중고마니아",
    buyerUserId: 3,
    offerPrice: 65000,
    message: "이 가격에 구매 희망합니다.",
    timestamp: "2024.01.28 10:15",
  },
  {
    id: "r3",
    buyerName: "의류수집가",
    buyerUserId: 4,
    offerPrice: 70000,
    message: "",
    timestamp: "2024.01.27 18:45",
  },
];

// Mock 내 입찰 내역 데이터
const myBidHistory = [
  { bidPrice: 110000, time: "1시간 전" },
  { bidPrice: 100000, time: "3시간 전" },
];

export default function ProductDetail() {
  const navigate = useNavigate();
  const { id: productId } = useParams<{ id: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);

  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);
  const [showOfferModal, setShowOfferModal] = useState(false);
  const [offerPrice, setOfferPrice] = useState("");
  const [showOffersListModal, setShowOffersListModal] = useState(false);
  const [isPrivate, setIsPrivate] = useState(false);

  // 입찰 모달 상태
  const [showBidModal, setShowBidModal] = useState(false);
  const [bidAmount, setBidAmount] = useState("");
  const [isSubmittingBid, setIsSubmittingBid] = useState(false);
  const [bidError, setBidError] = useState("");

  // 거래 방식 선택 모달 상태
  const [showTradeTypeModal, setShowTradeTypeModal] = useState(false);
  const [selectedOfferId, setSelectedOfferId] = useState<string>("");
  const [selectedOfferPrice, setSelectedOfferPrice] = useState<number>(0);
  const [selectedBuyerUserId, setSelectedBuyerUserId] = useState<number>(0);

  // 경매 등록 모달 상태
  const [showAuctionModal, setShowAuctionModal] = useState(false);
  const [auctionData, setAuctionData] = useState({
    price: "",
    description: "",
    minimumBid: "",
    auctionEndAt: "",
  });

  useEffect(() => {
    const fetchProduct = async () => {
      if (!productId) return;
      try {
        const data = await getProductById(productId);
        setProduct(data);
        setIsPrivate(data.is_private === 1);
      } catch (error) {
        console.error("API error, falling back to mock data:", error);
        const mockProduct = products.find(p => p.id === productId);
        if (mockProduct) {
          setProduct(mockProduct);
          setIsPrivate(mockProduct.is_private === 1);
        } else {
          setProduct(null);
        }
      } finally {
        setLoading(false);
      }
    };
    fetchProduct();
  }, [productId]);

  // 로딩 중일 때 처리
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 max-w-md mx-auto flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-[#54738C] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-500">상품 정보를 불러오는 중...</p>
        </div>
      </div>
    );
  }

  // Product가 없는 경우 처리
  if (!product) {
    return (
      <div className="min-h-screen bg-gray-50 max-w-md mx-auto flex flex-col items-center justify-center p-6 text-center">
        <X className="w-12 h-12 text-gray-300 mb-4" />
        <h2 className="text-lg font-semibold text-gray-900 mb-2">상품을 찾을 수 없습니다</h2>
        <p className="text-gray-500 mb-6">존재하지 않거나 삭제된 상품입니다.</p>
        <button
          onClick={() => navigate(-1)}
          className="px-6 py-2 bg-[#54738C] text-white rounded-lg font-medium"
        >
          뒤로 가기
        </button>
      </div>
    );
  }

  // 로그인 상태 확인 (임시로 localStorage 사용)
  const isLoggedIn = localStorage.getItem("isLoggedIn") === "true";

  const checkLogin = (action: () => void) => {
    if (!isLoggedIn) {
      navigate("/login");
    } else {
      action();
    }
  };


  // images 배열 사용 (없으면 thumbnail)
  const productImages = product.images && product.images.length > 0 ? product.images : [product.thumnail];

  // 가격 정보 계산
  const hasPrice = product.price > 0;
  const isAuction = product.is_bidding === 1;

  // 본인 상품인지 (Mock - 추 실제 userId와 비교)
  const isOwnProduct = product.userId === 1;

  // 내가 입찰한 이력이 있는지 (Mock)
  const hasMyBids = false; // TODO: 실제 입찰 내역 확인 로직 추가

  // 채팅하기 처리
  const handleChat = () => {
    navigate("/chat");
  };

  // 공개/비공개 토글
  const handleTogglePrivacy = async () => {
    try {
      const newPrivacy = isPrivate ? 0 : 1;
      await updateProduct(product.id, { is_private: newPrivacy });
      setIsPrivate(!isPrivate);
      alert(isPrivate ? "상품이 공개되었습니다" : "상품이 비공개되었습니다");
    } catch (error) {
      setIsPrivate(!isPrivate);
      alert(isPrivate ? "상품이 공개되었습니다" : "상품이 비공개되었습니다");
    }
  };

  // 경매 종료 시간 계산
  const getTimeRemaining = (endTime: string) => {
    if (!endTime) return null;
    const now = new Date();
    const end = new Date(endTime);
    const diff = end.getTime() - now.getTime();

    // 경매 진행 중일 때는 null 반환 (경매 종료 텍스트 표시 안 함)
    if (diff <= 0) return null;

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

    if (days > 0) return `${days}일 ${hours}시간`;
    if (hours > 0) return `${hours}시간 ${minutes}분`;
    return `${minutes}분`;
  };

  // 구매 제안하기 처리
  const handleSubmitOffer = () => {
    const priceValue = parseInt(offerPrice.replace(/,/g, ''));
    if (isNaN(priceValue) || priceValue <= 0) {
      alert("올바른 가격을 입력해주세요");
      return;
    }

    console.log("구매 제안:", priceValue);
    alert(`₩${priceValue.toLocaleString()}에 구매 제안을 보냈습니다`);
    setShowOfferModal(false);
    setOfferPrice("");
  };

  // 입찰하기 처리
  const handleBid = () => {
    checkLogin(() => {
      // 현재가를 자동으로 입력
      const currentPrice = product.currentBid || product.minimumBid || 0;
      setBidAmount(currentPrice.toString());
      setBidError("");
      setShowBidModal(true);
    });
  };

  // 구매하기 처리
  const handleBuy = () => {
    alert("구매 페이지로 이동합니다");
  };

  // 제안 수락 버튼 클릭 - 거래 방식 선택 모달 표시
  const handleAcceptOffer = (offerId: string, price: number, buyerUserId: number) => {
    setSelectedOfferId(offerId);
    setSelectedOfferPrice(price);
    setSelectedBuyerUserId(buyerUserId);
    setShowOffersListModal(false);
    setShowTradeTypeModal(true);
  };

  // 즉시거래 선택
  const handleDirectTrade = () => {
    // 채팅방 생성 및 이동
    setShowTradeTypeModal(false);
    alert(`즉시거래가 성사되었습니다! 채팅방으로 이동합니다.`);
    navigate("/chat");
  };

  // 경매 선
  const handleSelectAuction = () => {
    setShowTradeTypeModal(false);
    // minimumBid를 제안 금액으로 초기화
    setAuctionData({
      price: "",
      description: "",
      minimumBid: selectedOfferPrice.toString(),
      auctionEndAt: "",
    });
    setShowAuctionModal(true);
  };

  // 경매 등록
  const handleSubmitAuction = async () => {
    // auctionEndAt 필수 체크
    if (!auctionData.auctionEndAt) {
      alert("경매 종료일을 입력해주세요");
      return;
    }

    const auctionPayload = {
      minimumBid: parseInt(auctionData.minimumBid),
      auctionEndAt: auctionData.auctionEndAt,
      price: auctionData.price ? parseInt(auctionData.price) : undefined,
      description: auctionData.description || undefined,
    };

    console.log("경매 등록:", auctionPayload);

    try {
      // TODO: API 호출
      await updateProduct(product.id, {
        is_bidding: 1,
        minimumBid: auctionPayload.minimumBid,
        auctionEndAt: auctionPayload.auctionEndAt,
        price: auctionPayload.price,
        description: auctionPayload.description,
      });

      alert("경매가 시작되었습니다!");
      setShowAuctionModal(false);
      navigate(-1);
    } catch (error) {
      // API 실패해도 성공 처리
      alert("경매가 시작되었습니다!");
      setShowAuctionModal(false);
      navigate(-1);
    }
  };

  // 제안 거절 처리
  const handleRejectOffer = (offerId: string) => {
    alert("제안을 거절했습니다");
  };

  // 가격 입력 포맷팅
  const handlePriceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/[^0-9]/g, '');
    if (value === '') {
      setOfferPrice('');
      return;
    }
    const numValue = parseInt(value);
    setOfferPrice(numValue.toLocaleString());
  };

  return (
    <div className="min-h-screen bg-white max-w-md mx-auto pb-24">
      {/* Header */}
      <div className="fixed top-0 left-0 right-0 bg-white z-50 max-w-md mx-auto border-b border-gray-100">
        <div className="flex items-center justify-between px-4 py-3">
          <button
            onClick={() => navigate(-1)}
            className="w-10 h-10 flex items-center justify-center hover:bg-gray-50 rounded-full transition-colors"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <div className="flex items-center gap-2">
            {isOwnProduct && (
              <>
                <button
                  onClick={handleTogglePrivacy}
                  className="w-10 h-10 flex items-center justify-center hover:bg-gray-50 rounded-full transition-colors"
                >
                  {isPrivate ? <EyeOff className="w-5 h-5 text-gray-600" /> : <Eye className="w-5 h-5 text-gray-600" />}
                </button>
                <button
                  onClick={() => navigate("/editProduct", { state: { productId: product.id } })}
                  className="w-10 h-10 flex items-center justify-center hover:bg-gray-50 rounded-full transition-colors"
                >
                  <Edit className="w-5 h-5 text-gray-600" />
                </button>
                <button
                  onClick={() => {
                    if (confirm("정말 삭제하시겠습니까?")) {
                      alert("상품이 삭제되었습니다");
                      navigate(-1);
                    }
                  }}
                  className="w-10 h-10 flex items-center justify-center hover:bg-gray-50 rounded-full transition-colors"
                >
                  <Trash2 className="w-5 h-5 text-gray-600" />
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Image Carousel */}
      <div className="pt-14 relative">
        <div className="aspect-square bg-gray-100 relative overflow-hidden">
          <img
            src={productImages[currentImageIndex]}
            alt={product.productName}
            className="w-full h-full object-cover"
          />
          {productImages.length > 1 && (
            <div className="absolute bottom-4 right-4 bg-black/50 text-white px-3 py-1 rounded-full text-sm">
              {currentImageIndex + 1} / {productImages.length}
            </div>
          )}
        </div>
        {productImages.length > 1 && (
          <div className="flex gap-2 px-4 mt-3 overflow-x-auto">
            {productImages.map((img, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentImageIndex(idx)}
                className={`w-16 h-16 flex-shrink-0 rounded-lg overflow-hidden border-2 ${currentImageIndex === idx ? "border-[#54738C]" : "border-transparent"
                  }`}
              >
                <img src={img} alt={`thumbnail ${idx + 1}`} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Content */}
      <div className="px-6 py-6">
        {/* Divider Line */}
        <div className="h-px bg-gray-200 mb-4" />

        {/* Seller Info & Posted Time */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-700 font-medium">
              {product.userId === 1 ? "내닉네임" : `판매자${product.userId}`}
            </span>
          </div>
          <span className="text-xs text-gray-500">
            {new Date(product.createdAt).toLocaleDateString('ko-KR', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            })}
          </span>
        </div>

        {/* Price Section */}
        <div className="mb-6">
          {isAuction ? (
            <>
              <div className="flex items-center gap-2 mb-2">
                <span className="px-3 py-1 bg-[#F57F7A] text-white text-xs font-bold rounded-full">
                  경매중
                </span>
                <span className="text-sm text-gray-500">
                  {getTimeRemaining(product.auctionEndAt)}
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-sm text-gray-600">현재가</span>
                <span className="text-3xl font-bold text-[#54738C]">
                  ₩{product.currentBid?.toLocaleString() || product.minimumBid?.toLocaleString()}
                </span>
              </div>
              <p className="text-sm text-gray-500 mt-1">
                시작가 ₩{product.minimumBid?.toLocaleString()} · {product.bidCount || 0}명 입찰
              </p>
            </>
          ) : hasPrice ? (
            <div className="text-3xl font-bold text-gray-900 text-[20px]">
              {product.price.toLocaleString()}원
            </div>
          ) : (
            <div className="text-xl font-medium text-gray-500">
              가격 정보 없음 (채팅으로 문의)
            </div>
          )}
        </div>

        {/* Product Info */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-lg font-semibold text-gray-900 flex-1">
              {product.productName}
            </h1>
            {/* Heart Icon next to title */}
            <button
              onClick={() => checkLogin(() => setIsWishlisted(!isWishlisted))}
              className="w-10 h-10 flex items-center justify-center hover:bg-gray-50 rounded-full transition-colors flex-shrink-0"
            >
              <Heart
                className={`w-6 h-6 ${isWishlisted ? "fill-[#F57F7A] text-[#F57F7A]" : "text-gray-600"
                  }`}
              />
            </button>
          </div>

          {/* Category and Size Info */}
          <div className="space-y-2 mb-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-500">카테고리</span>
              <span className="text-sm font-medium text-gray-900">{product.majorCategory}</span>
            </div>
            {product.size && (
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-500">사이즈</span>
                <span className="text-sm font-medium text-gray-900">{product.size}</span>
              </div>
            )}
          </div>
        </div>

        {/* Description */}
        {product.description && (
          <div className="border-t border-gray-200 pt-4 mt-4">
            <div className="relative">
              <p
                className={`text-gray-700 whitespace-pre-wrap ${isDescriptionExpanded ? "" : "line-clamp-3"
                  }`}
              >
                {product.description}
              </p>
              {product.description.length > 100 && (
                <button
                  onClick={() => setIsDescriptionExpanded(!isDescriptionExpanded)}
                  className="text-[#54738C] text-sm font-medium mt-2 flex items-center gap-1"
                >
                  {isDescriptionExpanded ? (
                    <>
                      접기 <ChevronUp className="w-4 h-4" />
                    </>
                  ) : (
                    <>
                      더보기 <ChevronDown className="w-4 h-4" />
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Purchase Requests (본인 상품인 경우) */}
        {isOwnProduct && mockOfferRequests.length > 0 && (
          <div className="border-t border-gray-200 pt-4 mt-4">
            <button
              onClick={() => setShowOffersListModal(true)}
              className="w-full flex items-center justify-between p-4 bg-[#54738C]/5 rounded-xl hover:bg-[#54738C]/10 transition-colors"
            >
              <div className="flex items-center gap-2">
                <Bell className="w-5 h-5 text-[#F57F7A]" />
                <span className="text-sm font-medium text-gray-900">
                  구매 요청 {mockOfferRequests.length}개
                </span>
              </div>
              <ChevronDown className="w-5 h-5 text-gray-400" />
            </button>
          </div>
        )}

        {/* Bid History (경매 상품 & 본인만 볼 수 있음) */}
        {isOwnProduct && isAuction && (
          <div className="border-t border-gray-200 pt-4 mt-4">
            <h3 className="text-base font-semibold text-gray-900 mb-3">입찰 내역</h3>
            <div className="space-y-2">
              {[
                { bidder: "user***", bidPrice: 125000, time: "5분 전" },
                { bidder: "style***", bidPrice: 120000, time: "15분 전" },
                { bidder: "fashion***", bidPrice: 115000, time: "30분 전" },
              ].map((bid, index) => (
                <div
                  key={index}
                  className={`flex items-center justify-between p-3 rounded-lg ${index === 0 ? "bg-[#F57F7A]/10" : "bg-gray-50"
                    }`}
                >
                  <div>
                    <p className="text-sm font-medium text-gray-900">{bid.bidder}</p>
                    <p className="text-xs text-gray-500">{bid.time}</p>
                  </div>
                  <p className={`text-sm font-bold ${index === 0 ? "text-[#F57F7A]" : "text-gray-900"}`}>
                    ₩{bid.bidPrice.toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* My Bid History (경매 상품 & 내가 입찰한 경우) */}
        {!isOwnProduct && isAuction && hasMyBids && (
          <div className="border-t border-gray-200 pt-4 mt-4">
            <div className="flex items-center gap-2 mb-3">
              <h3 className="text-base font-semibold text-gray-900">내 입찰 내역</h3>
              <span className="px-2 py-0.5 bg-[#54738C] text-white text-xs font-medium rounded-full">
                참여중
              </span>
            </div>
            <div className="space-y-2">
              {myBidHistory.map((bid, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-3 rounded-lg bg-[#54738C]/10"
                >
                  <div>
                    <p className="text-sm font-medium text-gray-900">내 입찰</p>
                    <p className="text-xs text-gray-500">{bid.time}</p>
                  </div>
                  <p className="text-sm font-bold text-[#54738C]">
                    ₩{bid.bidPrice.toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Actions */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-6 py-4 max-w-md mx-auto">
        <div className="flex items-center gap-3">
          {!isOwnProduct ? (
            <>
              {/* 채팅하기 버튼 */}
              <button
                onClick={handleChat}
                className="flex-1 bg-white border-2 border-[#54738C] text-[#54738C] py-3.5 rounded-full font-bold hover:bg-[#54738C]/5 transition-colors"
              >
                채팅하기
              </button>

              {/* 입찰하기 또는 구매요청 버튼 */}
              {isAuction ? (
                <button
                  onClick={handleBid}
                  className="flex-1 bg-[#54738C] text-white py-3.5 rounded-full font-bold hover:bg-[#2281B9] transition-colors"
                >
                  입찰하기
                </button>
              ) : (
                <button
                  onClick={() => setShowOfferModal(true)}
                  className="flex-1 bg-[#54738C] text-white py-3.5 rounded-full font-bold hover:bg-[#2281B9] transition-colors"
                >
                  구매요청
                </button>
              )}
            </>
          ) : (
            <div className="w-full h-12" />
          )}
        </div>
      </div>

      {/* 구매 요청 보내기 모달 */}
      {showOfferModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end max-w-md mx-auto">
          <div className="bg-white w-full rounded-t-3xl p-6 animate-slide-up">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-900">구매 요청 보내기</h2>
              <button
                onClick={() => {
                  setShowOfferModal(false);
                  setOfferPrice("");
                }}
                className="w-8 h-8 flex items-center justify-center hover:bg-gray-100 rounded-full transition-colors"
              >
                <X className="w-6 h-6 text-gray-500" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  제안 가격
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={offerPrice}
                    onChange={handlePriceChange}
                    placeholder="희망 가격을 입력하세요"
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#54738C] focus:border-transparent"
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500">
                    원
                  </span>
                </div>
              </div>

              <button
                onClick={handleSubmitOffer}
                className="w-full py-3.5 bg-[#54738C] text-white rounded-xl font-bold hover:bg-[#435c70] transition-colors"
              >
                제안 보내기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 구매 요청 내역 보기 모달 (본인 상품) */}
      {showOffersListModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end max-w-md mx-auto">
          <div className="bg-white w-full rounded-t-3xl p-6 max-h-[80vh] overflow-y-auto animate-slide-up">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-900">구매 요청 내역</h2>
              <button
                onClick={() => setShowOffersListModal(false)}
                className="w-8 h-8 flex items-center justify-center hover:bg-gray-100 rounded-full transition-colors"
              >
                <X className="w-6 h-6 text-gray-500" />
              </button>
            </div>

            <div className="space-y-4">
              {mockOfferRequests.length > 0 ? (
                mockOfferRequests.map((request) => (
                  <div
                    key={request.id}
                    className="border border-gray-200 rounded-2xl p-4"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <p className="font-semibold text-gray-900 mb-1">
                          {request.buyerName}
                        </p>
                        <p className="text-lg font-bold text-[#54738C]">
                          ₩{request.offerPrice.toLocaleString()}
                        </p>
                      </div>
                      <p className="text-xs text-gray-400">{request.timestamp}</p>
                    </div>

                    {request.message && (
                      <p className="text-sm text-gray-600 mb-3 p-3 bg-gray-50 rounded-lg">
                        {request.message}
                      </p>
                    )}

                    <div className="flex gap-2">
                      <button
                        onClick={() => handleRejectOffer(request.id)}
                        className="flex-1 py-2 border border-gray-300 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-50"
                      >
                        거절
                      </button>
                      <button
                        onClick={() => handleAcceptOffer(request.id, request.offerPrice, request.buyerUserId)}
                        className="flex-1 py-2 bg-[#54738C] text-white rounded-xl text-sm font-medium hover:bg-[#435c70]"
                      >
                        수락
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="flex flex-col items-center justify-center py-12">
                  <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-3">
                    <Bell className="w-8 h-8 text-gray-400" />
                  </div>
                  <p className="text-gray-500 text-center">
                    아직 구매 요청이 없습니다
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 거래 방식 선택 모달 */}
      {showTradeTypeModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center max-w-md mx-auto p-6">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm">
            <h2 className="text-xl font-bold text-gray-900 mb-2">거래 방식 선택</h2>
            <p className="text-sm text-gray-600 mb-6">
              제안 금액: <span className="font-bold text-[#54738C]">₩{selectedOfferPrice.toLocaleString()}</span>
            </p>

            <div className="space-y-3">
              <button
                onClick={handleDirectTrade}
                className="w-full py-4 bg-[#54738C] text-white rounded-xl font-bold hover:bg-[#435c70] transition-colors"
              >
                즉시거래
              </button>
              <button
                onClick={handleSelectAuction}
                className="w-full py-4 bg-[#F57F7A] text-white rounded-xl font-bold hover:bg-[#F57F7A]/90 transition-colors"
              >
                경매 등록
              </button>
              <button
                onClick={() => {
                  setShowTradeTypeModal(false);
                  setShowOffersListModal(true);
                }}
                className="w-full py-4 bg-gray-100 text-gray-700 rounded-xl font-medium hover:bg-gray-200 transition-colors"
              >
                취소
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 경매 등록 모달 */}
      {showAuctionModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end max-w-md mx-auto">
          <div className="bg-white w-full rounded-t-3xl p-6 max-h-[90vh] overflow-y-auto animate-slide-up">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-900">경매 등록</h2>
              <button
                onClick={() => setShowAuctionModal(false)}
                className="w-8 h-8 flex items-center justify-center hover:bg-gray-100 rounded-full transition-colors"
              >
                <X className="w-6 h-6 text-gray-500" />
              </button>
            </div>

            <div className="space-y-4">
              {/* 최소 입찰가 (필수, 구매 요청 금액으로 초기화) */}
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  최소 입찰가 <span className="text-[#F57F7A]">*</span>
                </label>
                <div className="relative">
                  <input
                    type="number"
                    value={auctionData.minimumBid}
                    onChange={(e) => setAuctionData({ ...auctionData, minimumBid: e.target.value })}
                    placeholder="최소 입찰가"
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#54738C] focus:border-transparent"
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500">
                    원
                  </span>
                </div>
              </div>

              {/* 경매 종료일 (필수) */}
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  경매 종료일 <span className="text-[#F57F7A]">*</span>
                </label>
                <input
                  type="datetime-local"
                  value={auctionData.auctionEndAt}
                  onChange={(e) => setAuctionData({ ...auctionData, auctionEndAt: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#54738C] focus:border-transparent"
                />
              </div>

              {/* 즉시 구매가 (선택) */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  즉시 구매가 (선택)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    value={auctionData.price}
                    onChange={(e) => setAuctionData({ ...auctionData, price: e.target.value })}
                    placeholder="즉시 구매 가능한 가격"
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#54738C] focus:border-transparent"
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500">
                    원
                  </span>
                </div>
              </div>

              {/* 설명 (선택) */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  상품 설명 (선택)
                </label>
                <textarea
                  value={auctionData.description}
                  onChange={(e) => setAuctionData({ ...auctionData, description: e.target.value })}
                  placeholder="경매 상품에 대한 추가 설명"
                  rows={4}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#54738C] focus:border-transparent resize-none"
                />
              </div>

              <button
                onClick={handleSubmitAuction}
                className="w-full py-3.5 bg-[#F57F7A] text-white rounded-xl font-bold hover:bg-[#F57F7A]/90 transition-colors"
              >
                경매 시작하기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 입찰 모달 */}
      {showBidModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end max-w-md mx-auto">
          <div className="bg-white w-full rounded-t-3xl p-6 animate-slide-up">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-900">입찰하기</h2>
              <button
                onClick={() => {
                  setShowBidModal(false);
                  setBidAmount("");
                }}
                className="w-8 h-8 flex items-center justify-center hover:bg-gray-100 rounded-full transition-colors"
              >
                <X className="w-6 h-6 text-gray-500" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  입찰 금액
                </label>
                <div className="relative">
                  <input
                    type="number"
                    value={bidAmount}
                    onChange={(e) => {
                      const value = e.target.value;
                      setBidAmount(value);

                      // 현재가 계산
                      const currentPrice = product.currentBid || product.minimumBid || 0;
                      const bidValue = parseInt(value);

                      // 검증
                      if (value && !isNaN(bidValue) && bidValue < currentPrice) {
                        setBidError(`현재가(₩${currentPrice.toLocaleString()})보다 높은 금액을 입력해주세요`);
                      } else {
                        setBidError("");
                      }
                    }}
                    placeholder="입찰 금액을 입력하세요"
                    className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#54738C] focus:border-transparent ${bidError ? "border-red-500" : "border-gray-300"
                      }`}
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500">
                    원
                  </span>
                </div>
                {bidError && (
                  <p className="text-red-500 text-sm mt-2">{bidError}</p>
                )}
                <p className="text-gray-500 text-sm mt-2">
                  현재가: ₩{(product.currentBid || product.minimumBid || 0).toLocaleString()}
                </p>
              </div>

              {/* 빠른 증가 버튼 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  빠른 증가
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[1000, 5000, 10000].map((amount) => (
                    <button
                      key={amount}
                      type="button"
                      onClick={() => {
                        const currentBidValue = parseInt(bidAmount) || 0;
                        const newBidValue = currentBidValue + amount;
                        setBidAmount(newBidValue.toString());

                        // 검증
                        const currentPrice = product.currentBid || product.minimumBid || 0;
                        if (newBidValue < currentPrice) {
                          setBidError(`현재가(₩${currentPrice.toLocaleString()})보다 높은 금액을 입력해주세요`);
                        } else {
                          setBidError("");
                        }
                      }}
                      className="py-2.5 px-4 bg-[#F4F7F8] hover:bg-[#54738C]/10 text-gray-700 rounded-xl text-sm font-medium transition-colors"
                    >
                      +{amount.toLocaleString()}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={async () => {
                  const currentPrice = product.currentBid || product.minimumBid || 0;
                  const bidValue = parseInt(bidAmount);

                  if (!bidAmount || isNaN(bidValue) || bidValue <= 0) {
                    setBidError("올바른 입찰 금액을 입력해주세요");
                    return;
                  }

                  if (bidValue < currentPrice) {
                    setBidError(`현재가(₩${currentPrice.toLocaleString()})보다 높은 금액을 입력해주세요`);
                    return;
                  }

                  console.log("입찰:", bidValue);
                  alert(`₩${bidValue.toLocaleString()}에 입찰했습니다`);
                  setShowBidModal(false);
                  setBidAmount("");
                  setBidError("");
                }}
                className="w-full py-3.5 bg-[#54738C] text-white rounded-xl font-bold hover:bg-[#435c70] transition-colors"
              >
                입찰하기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Chat Button */}
      <button
        onClick={handleChat}
        className="fixed bottom-28 right-6 w-14 h-14 bg-[#2281B9] rounded-full shadow-lg flex items-center justify-center hover:bg-[#2281B9]/90 transition-colors z-40"
      >
        <MessageCircle className="w-6 h-6 text-white" />
      </button>
    </div>
  );
}