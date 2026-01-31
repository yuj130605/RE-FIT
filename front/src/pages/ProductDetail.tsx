import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router";
import { ChevronLeft, ChevronDown, ChevronUp, X, Bell, Edit, Trash2, MessageCircle, Eye, EyeOff, Heart } from "lucide-react";
import { useSelector } from "react-redux";
import type { RootState } from "@/store";

import {
  getClothesDetailApi,
  deleteClothesApi,
  toggleClothesVisibilityApi
} from "@/api/clothes";

import {
  createPurchaseRequestApi,
  getReceivedRequestsApi,
  deletePurchaseRequestApi,
  acceptPurchaseRequestAsFixedApi,
  acceptPurchaseRequestAsAuctionApi
} from "@/api/purchase";

import {
  getBidHistoryApi,
  placeBidApi
} from "@/api/auction";

import {
  getWishlistApi,
  addWishlistApi,
  removeWishlistApi
} from "@/api/wishlist";

import type { ClothesDetailResponse } from "@/types/clothes";
import type { PurchaseRequestDto } from "@/types/purchase";
import type { BidDto } from "@/types/auction";
import BottomNav from "@/components/BottomNav";

export default function ProductDetail() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const clothesId = Number(id);

  // Redux: Get current user info
  const userId = useSelector((state: RootState) => state.auth.userId);

  const [product, setProduct] = useState<ClothesDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);

  // UI States
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);
  const [isPrivate, setIsPrivate] = useState(false);

  // Offer States
  const [showOfferModal, setShowOfferModal] = useState(false);
  const [offerPrice, setOfferPrice] = useState("");
  const [showOffersListModal, setShowOffersListModal] = useState(false);
  const [receivedRequests, setReceivedRequests] = useState<PurchaseRequestDto[]>([]);
  const [isLoadingRequests, setIsLoadingRequests] = useState(false);

  // Bid States
  const [showBidModal, setShowBidModal] = useState(false);
  const [bidAmount, setBidAmount] = useState("");
  const [bidHistory, setBidHistory] = useState<BidDto[]>([]); // For owner or specific view
  const [bidError, setBidError] = useState("");


  // Trade Type Selection States
  const [showTradeTypeModal, setShowTradeTypeModal] = useState(false);
  const [selectedOfferId, setSelectedOfferId] = useState<number | null>(null);
  const [selectedOfferPrice, setSelectedOfferPrice] = useState<number>(0);

  // Auction Creation States
  const [showAuctionModal, setShowAuctionModal] = useState(false);
  const [auctionData, setAuctionData] = useState({
    minimumBid: "",
    auctionEndAt: "",
    description: "",
  });

  // Simple Toast State
  const [toastMessage, setToastMessage] = useState("");

  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => {
        setToastMessage("");
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  useEffect(() => {
    const fetchProduct = async () => {
      if (isNaN(clothesId)) return;
      try {
        const data = await getClothesDetailApi(clothesId);
        setProduct(data);
        setIsPrivate(data.isPrivate === 1);

        // Check wishlist status
        if (userId) {
          const wishlistRes = await getWishlistApi({ size: 100 });
          const isLiked = wishlistRes.items.some(item => item.clothesId === clothesId);
          setIsWishlisted(isLiked);
        }
      } catch (error) {
        console.error("Failed to load product", error);
      } finally {
        setLoading(false);
      }
    };
    fetchProduct();
  }, [clothesId, userId]);

  // Load received requests if owner
  useEffect(() => {
    if (product?.isOwner && userId) {
      loadReceivedRequests();
    }
  }, [product, userId]);

  const loadReceivedRequests = async () => {
    try {
      setIsLoadingRequests(true);
      const res = await getReceivedRequestsApi(clothesId, { size: 100 });
      setReceivedRequests(res.content);
    } catch (error) {
      console.error("Failed to load requests", error);
    } finally {
      setIsLoadingRequests(false);
    }
  };

  const handleTogglePrivacy = async () => {
    try {
      await toggleClothesVisibilityApi(clothesId);
      setIsPrivate(!isPrivate); // Optimistic update
      alert(!isPrivate ? "상품이 비공개되었습니다" : "상품이 공개되었습니다");
    } catch (error) {
      console.error("Failed to toggle privacy", error);
    }
  };

  const handleDelete = async () => {
    if (confirm("정말 삭제하시겠습니까?")) {
      try {
        await deleteClothesApi(clothesId);
        alert("상품이 삭제되었습니다");
        navigate(-1);
      } catch (error) {
        console.error("Failed to delete", error);
      }
    }
  };

  const handlePriceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/[^0-9]/g, '');
    if (value === '') {
      setOfferPrice('');
      return;
    }
    const numValue = parseInt(value);
    setOfferPrice(numValue.toLocaleString());
  };

  const handleWishlistToggle = async () => {
    if (!userId) {
      alert("로그인이 필요합니다.");
      return;
    }

    if (product?.isOwner) {
      setToastMessage("내 옷은 찜할 수 없습니다");
      return;
    }

    try {
      if (isWishlisted) {
        await removeWishlistApi(clothesId);
        setIsWishlisted(false);
      } else {
        await addWishlistApi(clothesId);
        setIsWishlisted(true);
      }
    } catch (error: any) {
      // Handle out-of-sync states
      if (error.response?.status === 409) {
        // Already exists
        setIsWishlisted(true);
      } else if (error.response?.status === 404) {
        // Not found (already removed)
        setIsWishlisted(false);
      } else if (error.response?.status === 400) {
        // Bad Request (e.g., Owner trying to wishlist own item)
        // Check for specific message if needed, or just show the toast as requested
        setToastMessage("내 옷은 찜할 수 없습니다");
      } else {
        console.error("Failed to toggle wishlist", error);
        setToastMessage("찜하기에 실패했습니다");
      }
    }
  };

  const handleSubmitOffer = async () => {
    const priceValue = parseInt(offerPrice.replace(/,/g, ''));
    if (isNaN(priceValue) || priceValue <= 0) {
      alert("올바른 가격을 입력해주세요");
      return;
    }

    try {
      await createPurchaseRequestApi(clothesId, { offerPrice: priceValue });
      alert(`₩${priceValue.toLocaleString()}에 구매 제안을 보냈습니다`);
      setShowOfferModal(false);
      setOfferPrice("");
    } catch (error) {
      console.error("Failed to submit offer", error);
      alert("구매 제안 실패");
    }
  };

  const handleAcceptOffer = (requestId: number, price: number) => {
    setSelectedOfferId(requestId);
    setSelectedOfferPrice(price);
    setShowOffersListModal(false);
    setShowTradeTypeModal(true);
  };

  const handleDirectTrade = async () => {
    if (!selectedOfferId) return;
    try {
      await acceptPurchaseRequestAsFixedApi(selectedOfferId);
      alert("즉시거래가 성사되었습니다! 채팅방으로 이동합니다.");
      navigate("/chat"); // TODO: Chat room creation might be handled by backend
    } catch (error) {
      console.error("Failed to accept as fixed", error);
      alert("거래 성사 실패");
    }
  };

  const handleSelectAuction = () => {
    setShowTradeTypeModal(false);
    setAuctionData({
      minimumBid: selectedOfferPrice.toString(),
      auctionEndAt: "",
      description: ""
    });
    setShowAuctionModal(true);
  };

  const handleSubmitAuction = async () => {
    if (!auctionData.auctionEndAt || !selectedOfferId) {
      alert("경매 종료일을 입력해주세요");
      return;
    }

    try {
      // Accept as Auction
      await acceptPurchaseRequestAsAuctionApi(selectedOfferId, {
        auction: true,
        auctionEndAt: `${auctionData.auctionEndAt}T23:59:59` // Simplification
      });
      alert("경매가 시작되었습니다!");
      setShowAuctionModal(false);
      // Refresh product to show auction status
      window.location.reload();
    } catch (error) {
      console.error("Failed to start auction", error);
      alert("경매 시작 실패");
    }
  };

  const handleChat = () => {
    // TODO: Implement chat room creation/navigation logic
    navigate("/chat");
  };

  const handleRejectOffer = async (requestId: number) => {
    if (confirm("제안을 거절하시겠습니까?")) {
      try {
        await deletePurchaseRequestApi(requestId);
        alert("제안을 거절했습니다");
        loadReceivedRequests(); // Refresh list
      } catch (error) {
        console.error("Failed to reject", error);
      }
    }
  };

  const handlePlaceBid = async () => {
    const bidValue = parseInt(bidAmount);
    const currentPrice = product?.price || 0;

    if (!bidAmount || isNaN(bidValue) || bidValue <= 0) {
      setBidError("올바른 입찰 금액을 입력해주세요");
      return;
    }

    if (bidValue <= currentPrice) {
      setBidError(`현재가(₩${currentPrice.toLocaleString()})보다 높은 금액을 입력해주세요`);
      return;
    }

    try {
      await placeBidApi(clothesId, { bidPrice: bidValue });
      alert(`₩${bidValue.toLocaleString()}에 입찰했습니다`);
      setShowBidModal(false);
      setBidAmount("");
      setBidError("");
      // Refresh product details to show updated current bid
      window.location.reload();
    } catch (error: any) {
      console.error("Failed to place bid", error);
      setBidError(error.response?.data?.message || "입찰 실패");
    }
  };

  // Helper for auction time remaining
  const getTimeRemaining = (endTime?: string) => {
    if (!endTime) return null;
    const now = new Date();
    const end = new Date(endTime);
    const diff = end.getTime() - now.getTime();
    if (diff <= 0) return "종료됨";

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));

    if (days > 0) return `${days}일 ${hours}시간`;
    return `${hours}시간 ${Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))}분`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#54738C]" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center">
        <p>상품을 찾을 수 없습니다.</p>
        <button onClick={() => navigate(-1)} className="mt-4 text-blue-500">뒤로가기</button>
      </div>
    );
  }

  // Derived states
  const isOwner = product.isOwner;
  const productImages = product.images && product.images.length > 0 ? product.images : [product.thumbnail];
  const isAuction = product.isBidding === 1;
  const hasPrice = product.price !== undefined && product.price > 0;

  return (
    <div className="min-h-screen bg-white max-w-md mx-auto pb-24">
      {/* Header */}
      <div className="fixed top-0 left-0 right-0 bg-white z-50 max-w-md mx-auto border-b border-gray-100">
        <div className="flex items-center justify-between px-4 py-3">
          <button onClick={() => navigate(-1)} className="w-10 h-10 flex items-center justify-center hover:bg-gray-50 rounded-full">
            <ChevronLeft className="w-6 h-6" />
          </button>
          {/* Actions for Owner */}
          <div className="flex items-center gap-2">
            {isOwner && (
              <>
                <button onClick={handleTogglePrivacy} className="w-10 h-10 flex items-center justify-center hover:bg-gray-50 rounded-full">
                  {isPrivate ? <EyeOff className="w-5 h-5 text-gray-600" /> : <Eye className="w-5 h-5 text-gray-600" />}
                </button>
                <button onClick={() => navigate("/editProduct", { state: { productId: clothesId } })} className="w-10 h-10 flex items-center justify-center hover:bg-gray-50 rounded-full">
                  <Edit className="w-5 h-5 text-gray-600" />
                </button>
                <button onClick={handleDelete} className="w-10 h-10 flex items-center justify-center hover:bg-gray-50 rounded-full">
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
          {productImages.length > 0 ? (
            <>
              <img src={productImages[currentImageIndex]} alt="Product" className="w-full h-full object-cover" />
              {productImages.length > 1 && (
                <div className="absolute bottom-4 right-4 bg-black/50 text-white px-3 py-1 rounded-full text-sm">
                  {currentImageIndex + 1} / {productImages.length}
                </div>
              )}
            </>
          ) : (
            <img src={product.thumbnail} alt="Product" className="w-full h-full object-cover" />
          )}
        </div>
        {/* Thumbnails */}
        {productImages.length > 1 && (
          <div className="flex gap-2 px-4 mt-3 overflow-x-auto">
            {productImages.map((img, idx) => (
              <button key={idx} onClick={() => setCurrentImageIndex(idx)}
                className={`w-16 h-16 flex-shrink-0 rounded-lg overflow-hidden border-2 ${currentImageIndex === idx ? "border-[#54738C]" : "border-transparent"}`}>
                <img src={img} alt="thumb" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Content */}
      <div className="px-6 py-6">
        <div className="h-px bg-gray-200 mb-4" />

        {/* Seller Info & Posted Time */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-700 font-medium">
              {product.isOwner ? "내 상품" : "판매자"}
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

        {/* Price & Auction Info */}
        <div className="mb-6">
          {isAuction ? (
            <>
              <div className="flex items-center gap-2 mb-2">
                <span className="px-3 py-1 bg-[#F57F7A] text-white text-xs font-bold rounded-full">경매중</span>
                <span className="text-sm text-gray-500">{getTimeRemaining(product.auctionEndAt)}</span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-sm text-gray-600">현재가</span>
                <span className="text-3xl font-bold text-[#54738C]">₩{product.currentBid?.toLocaleString() || product.minimumBid?.toLocaleString()}</span>
              </div>
              <p className="text-sm text-gray-500 mt-1">
                시작가 ₩{product.minimumBid?.toLocaleString()} · {product.bidCount || 0}명 입찰
              </p>
            </>
          ) : hasPrice ? (
            <div className="text-3xl font-bold text-gray-900">₩{product.price?.toLocaleString()}</div>
          ) : (
            <div className="text-xl font-medium text-gray-500">가격 정보 없음</div>
          )}
        </div>

        <div className="flex items-center justify-between mb-4">
          <h1 className="text-lg font-semibold text-gray-900 flex-1">
            {product.majorCategory} - {product.subCategory}
          </h1>
          <button onClick={handleWishlistToggle} className="w-10 h-10 flex items-center justify-center hover:bg-gray-50 rounded-full">
            <Heart className={`w-6 h-6 ${isWishlisted ? "fill-[#F57F7A] text-[#F57F7A]" : "text-gray-600"}`} />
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

        {/* Description */}
        {product.description && (
          <div className="mt-4">
            <p className={`text-gray-700 whitespace-pre-wrap ${isDescriptionExpanded ? "" : "line-clamp-3"}`}>
              {product.description}
            </p>
            <button onClick={() => setIsDescriptionExpanded(!isDescriptionExpanded)} className="text-[#54738C] text-sm font-medium mt-2 flex items-center gap-1">
              {isDescriptionExpanded ? <>접기 <ChevronUp className="w-4 h-4" /></> : <>더보기 <ChevronDown className="w-4 h-4" /></>}
            </button>
          </div>
        )}

        {/* Owner specific: Received Requests */}
        {isOwner && receivedRequests.length > 0 && (
          <div className="border-t border-gray-200 pt-4 mt-4">
            <button onClick={() => setShowOffersListModal(true)} className="w-full flex items-center justify-between p-4 bg-[#54738C]/5 rounded-xl">
              <div className="flex items-center gap-2">
                <Bell className="w-5 h-5 text-[#F57F7A]" />
                <span className="text-sm font-medium text-gray-900">구매 요청 {receivedRequests.length}개</span>
              </div>
              <ChevronDown className="w-5 h-5 text-gray-400" />
            </button>
          </div>
        )}

        {/* Bid History section omitted as backend data is not yet available */}
      </div>

      {/* Bottom Actions */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-6 py-4 max-w-md mx-auto">
        <div className="flex items-center gap-3">
          {!isOwner ? (
            <>
              <button onClick={handleChat} className="flex-1 bg-white border-2 border-[#54738C] text-[#54738C] py-3.5 rounded-full font-bold">
                채팅하기
              </button>
              {isAuction ? (
                <button onClick={() => setShowBidModal(true)} className="flex-1 bg-[#54738C] text-white py-3.5 rounded-full font-bold">
                  입찰하기
                </button>
              ) : (
                <button onClick={() => setShowOfferModal(true)} className="flex-1 bg-[#54738C] text-white py-3.5 rounded-full font-bold">
                  구매요청
                </button>
              )}
            </>
          ) : (
            <div className="w-full h-12" />
          )}
        </div>
      </div>

      {/* Purchase Request Modal */}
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

      {/* Received Offers Modal (Owner) */}
      {showOffersListModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end max-w-md mx-auto">
          <div className="bg-white w-full rounded-t-3xl p-6 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-900">구매 요청 내역</h2>
              <button onClick={() => setShowOffersListModal(false)} className="w-8 h-8 flex items-center justify-center hover:bg-gray-100 rounded-full">
                <X className="w-6 h-6 text-gray-500" />
              </button>
            </div>

            <div className="space-y-4">
              {receivedRequests.length > 0 ? (
                receivedRequests.map(req => (
                  <div key={req.requestId} className="border border-gray-200 rounded-2xl p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <p className="font-semibold text-gray-900 mb-1">{req.offererNickname}</p>
                        <p className="text-lg font-bold text-[#54738C]">₩{req.offerPrice.toLocaleString()}</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => handleRejectOffer(req.requestId)} className="flex-1 py-2 border border-gray-300 text-gray-700 rounded-xl text-sm font-medium">
                        거절
                      </button>
                      <button onClick={() => handleAcceptOffer(req.requestId, req.offerPrice)} className="flex-1 py-2 bg-[#54738C] text-white rounded-xl text-sm font-medium">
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

      {/* Trade Type Selection Modal */}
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

      {/* Auction Modal */}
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
                    readOnly
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl bg-gray-100 text-gray-500"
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
                  type="date"
                  value={auctionData.auctionEndAt}
                  onChange={(e) => setAuctionData({ ...auctionData, auctionEndAt: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#54738C] focus:border-transparent"
                />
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

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-24 left-1/2 transform -translate-x-1/2 px-6 py-3 bg-gray-800/90 text-white rounded-full text-sm font-medium shadow-lg z-50 animate-fade-in-up transition-opacity duration-300">
          {toastMessage}
        </div>
      )}
    </div>
  );
}