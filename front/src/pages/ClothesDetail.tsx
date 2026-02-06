import { useState, useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router";
import { ChevronLeft, ChevronDown, ChevronRight, X, Bell, Edit, Trash2, Eye, EyeOff, Heart, Flame, Camera } from "lucide-react";
import { useSelector } from "react-redux";
import type { RootState } from "@/store";

import {
  getClothesDetailApi,
  deleteClothesApi,
  toggleClothesVisibilityApi,
  addClothesImagesApi,
  deleteAddedImageApi
} from "@/api/clothes";

import {
  createPurchaseRequestApi,
  getReceivedRequestsApi,
  deletePurchaseRequestApi,
  acceptPurchaseRequestAsFixedApi,
  acceptPurchaseRequestAsAuctionApi
} from "@/api/purchase";

import {
  placeBidApi,
  getBidHistoryApi
} from "@/api/auction";
import type { BidDto } from "@/types/auction";
import {
  createChatRoomApi
} from "@/api/chat";

import {
  getWishlistApi,
  addWishlistApi,
  removeWishlistApi
} from "@/api/wishlist";
import {
  getUserProfileApi
} from "@/api/user";

import type { ClothesDetailResponse } from "@/types/clothes";
import type { PurchaseRequestDto } from "@/types/purchase";
import OfferModal from "@/components/OfferModal";
import OffersListModal from "@/components/OffersListModal";
import TradeTypeModal from "@/components/TradeTypeModal";
import BidModal from "@/components/BidModal";
import AuctionRegisterModal from "@/components/AuctionRegisterModal";
import BidHistoryModal from "@/components/BidHistoryModal";
import useImagePicker from "@/hooks/useImagePicker";
import ImageActionSheet from "@/components/common/ImageActionSheet";

// import type { PurchaseRequestDto } from "@/types/purchase";
// import type { BidDto } from "@/types/auction";
// import BottomNav from "@/components/BottomNav";

export default function ClothesDetail({ clothesId: propId, onClose }: { clothesId?: number; onClose?: () => void } = {}) {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const clothesId = propId ?? Number(id);

  // Redux: Get current user info
  const userId = useSelector((state: RootState) => state.auth.userId);
  const authNickname = useSelector((state: RootState) => state.auth.nickname);

  const [product, setProduct] = useState<ClothesDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [ownerNickname, setOwnerNickname] = useState<string>("");
  const [ownerAvatar, setOwnerAvatar] = useState<string | undefined>(undefined);
  const [ownerHeight, setOwnerHeight] = useState<number | undefined>(undefined);
  const [ownerWeight, setOwnerWeight] = useState<number | undefined>(undefined);

  // UI States
  const scrollRef = useRef<HTMLDivElement>(null);
  const thumbnailScrollRef = useRef<HTMLDivElement>(null);
  const hasShownForbiddenAlert = useRef(false); // 403 alert 중복 방지
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [touchStart, setTouchStart] = useState(0);
  const [touchEnd, setTouchEnd] = useState(0);
  const [isWishlisted, setIsWishlisted] = useState(false);
  // Description is always visible in ProductDetail style
  const [isPrivate, setIsPrivate] = useState(false);

  // Offer States
  const [showOfferModal, setShowOfferModal] = useState(false);

  const [showOffersListModal, setShowOffersListModal] = useState(false);
  const [receivedRequests, setReceivedRequests] = useState<PurchaseRequestDto[]>([]);
  // const [isLoadingRequests, setIsLoadingRequests] = useState(false);

  // Bid States
  const [showBidModal, setShowBidModal] = useState(false);
  const [showBidHistoryModal, setShowBidHistoryModal] = useState(false);
  const [bidHistory, setBidHistory] = useState<BidDto[]>([]);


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

  const [isOfferSubmitting, setIsOfferSubmitting] = useState(false);

  // Direct Trade Confirmation States
  const [showTradeConfirmModal, setShowTradeConfirmModal] = useState(false);
  const [showTradeInfoModal, setShowTradeInfoModal] = useState(false);

  // Simple Toast State
  const [toastMessage, setToastMessage] = useState("");
  const [timeRemaining, setTimeRemaining] = useState<string>("");

  // Image Picker Logic
  const [isActionSheetOpen, setIsActionSheetOpen] = useState(false);
  const { renderInputs, selectCamera, selectGallery, isLoading: isImageLoading } = useImagePicker({
    onImageSelected: async (file) => {
      // Direct upload upon selection
      if (!clothesId) return;

      const currentCount = (product?.images?.length || 0) + (product?.thumbnail ? 1 : 0);
      if (currentCount >= 10) {
        setToastMessage("이미지는 최대 10장까지만 등록 가능합니다.");
        return;
      }

      try {
        // Wrap file in array for API
        await addClothesImagesApi(clothesId, [file]);
        setToastMessage("이미지가 추가되었습니다");
        loadProduct(); // Refresh
      } catch (error) {
        console.error("Failed to upload image", error);
        setToastMessage("이미지 업로드 실패");
      }
    },
    onError: (error) => {
      setToastMessage("이미지를 불러오는데 실패했습니다.");
      console.error(error);
    }
  });

  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => {
        setToastMessage("");
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  const loadProduct = async () => {
    if (isNaN(clothesId)) return;
    try {
      const data = await getClothesDetailApi(clothesId);
      setProduct(data);
      console.log("Product Data Loaded:", data); // DEBUG LOG
      setIsPrivate(Number(data.isPrivate) === 1 || (data.isPrivate as any) === true);

      if (data.ownerId) {
        // Always fetch profile to get specific details like height/weight
        // Optimization: Could potentially skip if we have full user data in Redux, but usually we don't.
        try {
          const profile = await getUserProfileApi(data.ownerId);
          console.log("Fetched Profile:", profile); // DEBUG LOG

          setOwnerNickname(profile.nickname);
          setOwnerAvatar(profile.avatarUrl);
          setOwnerHeight(profile.height);
          setOwnerWeight(profile.weight);
        } catch (error) {
          console.error("Failed to load owner profile", error);
          // Fallback for nickname if we have it locally and it's the owner
          if (data.isOwner && authNickname) {
            setOwnerNickname(authNickname);
          } else {
            setOwnerNickname("");
          }
        }
      } else {
        setOwnerNickname("");
        setOwnerHeight(undefined);
        setOwnerWeight(undefined);
      }

      // Check wishlist status
      if (userId) {
        const wishlistRes = await getWishlistApi({ size: 100 });
        const isLiked = wishlistRes.items.some(item => item.clothesId === clothesId);
        setIsWishlisted(isLiked);
      }
    } catch (error: any) {
      console.error("Failed to load product", error);
      // 비공개 의류 접근 시 403 에러 처리 (중복 방지)
      if (error.response?.status === 403 && !hasShownForbiddenAlert.current) {
        hasShownForbiddenAlert.current = true;
        alert(error.response?.data?.message || "비공개 의류입니다.");
        navigate(-1);
        return;
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProduct();
  }, [clothesId, userId, authNickname]);

  // Load received requests if owner
  useEffect(() => {
    if (product?.isOwner && userId) {
      loadReceivedRequests();
    }
  }, [product, userId]);

  const loadReceivedRequests = async () => {
    try {
      // setIsLoadingRequests(true);
      const res = await getReceivedRequestsApi(clothesId, { size: 100 });
      setReceivedRequests(res.items || []);
    } catch (error) {
      console.error("Failed to load requests", error);
      setReceivedRequests([]);
    } finally {
      // setIsLoadingRequests(false);
    }
  };

  const handleTogglePrivacy = async () => {
    try {
      await toggleClothesVisibilityApi(clothesId);
      setIsPrivate(!isPrivate); // Optimistic update
      setToastMessage(!isPrivate ? "상품이 비공개되었습니다" : "상품이 공개되었습니다");
    } catch (error) {
      console.error("Failed to toggle privacy", error);
    }
  };

  // 입찰하기 제출
  const handleSubmitBid = async (bidValue: number) => {
    try {
      await placeBidApi(clothesId, { bidPrice: bidValue });
      setToastMessage(`${bidValue.toLocaleString()}원에 입찰했습니다`);
      setShowBidModal(false);
      loadProduct(); // Refresh product data to show new current bid
    } catch (error: any) {
      console.error("Failed to place bid", error);
      const errorMessage = error.response?.data?.message || "입찰에 실패했습니다.";
      setToastMessage(errorMessage);
    }
  };

  const handleDelete = async () => {
    if (confirm("정말 삭제하시겠습니까?")) {
      try {
        await deleteClothesApi(clothesId);
        setToastMessage("상품이 삭제되었습니다");
        setTimeout(() => {
          navigate(-1);
        }, 1000);
      } catch (error: any) {
        console.error("Failed to delete", error);
        const errorMessage = error.response?.data?.message || "삭제에 실패했습니다.";
        setToastMessage(errorMessage);
      }
    }
  };



  // Wishlist count state is now local to handle optimistic updates
  const [wishlistCount, setWishlistCount] = useState(0);

  useEffect(() => {
    if (product) {
      setWishlistCount(product.wishlistCount);
    }
  }, [product]);

  const handleWishlistToggle = async () => {
    if (!userId) {
      setToastMessage("로그인이 필요합니다.");
      return;
    }

    if (product?.isOwner) {
      setToastMessage("내 옷은 찜할 수 없습니다");
      return;
    }

    // Optimistic Update
    const previousIsWishlisted = isWishlisted;
    const previousCount = wishlistCount;

    setIsWishlisted(!previousIsWishlisted);
    setWishlistCount(prev => previousIsWishlisted ? Math.max(0, prev - 1) : prev + 1);

    try {
      if (previousIsWishlisted) {
        await removeWishlistApi(clothesId);
      } else {
        await addWishlistApi(clothesId);
      }
    } catch (error: any) {
      // Revert on failure
      setIsWishlisted(previousIsWishlisted);
      setWishlistCount(previousCount);

      if (error.response?.status === 409) {
        // Actually already liked, ensure state is true
        setIsWishlisted(true);
      } else if (error.response?.status === 404) {
        // Actually not liked, ensure state is false
        setIsWishlisted(false);
      } else if (error.response?.status === 400) {
        setToastMessage("내 옷은 찜할 수 없습니다");
      } else {
        console.error("Failed to toggle wishlist", error);
        setToastMessage("찜하기에 실패했습니다");
      }
    }
  };

  const handleSubmitOffer = async (priceValue: number) => {
    if (isOfferSubmitting) return;
    setIsOfferSubmitting(true);

    try {
      await createPurchaseRequestApi(clothesId, { offerPrice: priceValue });
      setToastMessage(`${priceValue.toLocaleString()}원에 구매 제안을 보냈습니다`);
      setShowOfferModal(false);
      // setOfferPrice(""); // No longer used state
    } catch (error: any) {
      console.error("Failed to submit offer", error);
      const errorMessage = error.response?.data?.message;
      if (error.response?.status === 409 || (error.response?.status === 400 && errorMessage === "이미 구매 요청을 보냈습니다.")) {
        setToastMessage("이미 구매 제안을 보낸 상품입니다.");
        setShowOfferModal(false);
        // setOfferPrice(""); // No longer used state
      } else {
        setToastMessage("구매 제안 실패: " + (errorMessage || "알 수 없는 오류"));
      }
    } finally {
      setIsOfferSubmitting(false);
    }
  };


  const handleAcceptOffer = (requestId: number, price: number) => {
    setSelectedOfferId(requestId);
    setSelectedOfferPrice(price);
    setShowOffersListModal(false);
    setShowTradeTypeModal(true);
  };

  // Store created chat room ID
  const [createdRoomId, setCreatedRoomId] = useState<number | null>(null);

  const handleDirectTrade = async () => {
    if (!selectedOfferId) return;

    // Find the buyer (offerer) from the selected request
    const request = receivedRequests.find(r => r.requestId === selectedOfferId);
    if (!request?.offererId) {
      setToastMessage("구매자 정보를 찾을 수 없습니다.");
      return;
    }

    try {
      // 1. Accept the purchase request
      await acceptPurchaseRequestAsFixedApi(selectedOfferId);

      // 2. Create chat room with the buyer immediately
      const chatRes = await createChatRoomApi({ otherUserId: request.offererId });
      setCreatedRoomId(chatRes.roomId);

      setShowTradeTypeModal(false);
      setShowTradeConfirmModal(true);
    } catch (error) {
      console.error("Failed to accept trade", error);
      setToastMessage("거래 성사 실패");
    }
  };

  const handleGoToChat = () => {
    setShowTradeConfirmModal(false);
    if (createdRoomId) {
      navigate(`/chat/${createdRoomId}`);
    } else {
      navigate("/chat");
    }
  };

  const handleSkipChat = () => {
    setShowTradeConfirmModal(false);
    setShowTradeInfoModal(true);
  };

  const handleCloseTradeInfo = () => {
    setShowTradeInfoModal(false);
    loadProduct(); // Refresh product data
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

  // Accept a purchase request and start auction. Accepts optional auctionEndAt passed from modal.
  const handleSubmitAuction = async (auctionEndAt?: string) => {
    const end = auctionEndAt ?? auctionData.auctionEndAt;
    if (!end || !selectedOfferId) {
      setToastMessage("경매 종료일을 입력해주세요");
      return;
    }

    try {
      // Normalize provided end value to LocalDateTime (yyyy-MM-ddTHH:mm:ss)
      let endIso = end;
      try {
        const d = new Date(end);
        if (!isNaN(d.getTime())) {
          // Format as LocalDateTime: yyyy-MM-ddTHH:mm:ss
          const year = d.getFullYear();
          const month = String(d.getMonth() + 1).padStart(2, "0");
          const day = String(d.getDate()).padStart(2, "0");
          const hours = String(d.getHours()).padStart(2, "0");
          const minutes = String(d.getMinutes()).padStart(2, "0");
          const seconds = String(d.getSeconds()).padStart(2, "0");
          endIso = `${year}-${month}-${day}T${hours}:${minutes}:${seconds}`;
        }
      } catch (e) {
        endIso = String(end);
      }

      // Accept as Auction — send expected fields `auction` and `auctionEndAt`
      await acceptPurchaseRequestAsAuctionApi(selectedOfferId, {
        auction: true,
        auctionEndAt: endIso,
      });
      setToastMessage("경매가 시작되었습니다!");
      setShowAuctionModal(false);
      // REFRESH: Instead of reload, just load product
      loadProduct();
    } catch (error: any) {
      console.error("Failed to start auction", error, error.response?.data ?? error.message);
      setToastMessage("경매 시작 실패");
    }
  };

  const handleChat = async () => {
    if (!product) return;
    if (!userId) {
      setToastMessage("로그인이 필요합니다.");
      navigate("/login");
      return;
    }

    if (!product.ownerId) {
      setToastMessage("판매자 정보를 찾을 수 없습니다.");
      return;
    }

    try {
      const res = await createChatRoomApi({ otherUserId: product.ownerId });
      navigate(`/chat/${res.roomId}`);
    } catch (error) {
      console.error("Failed to create/get chat room", error);
      setToastMessage("채팅방 연결에 실패했습니다.");
    }
  };

  const handleRejectOffer = async (requestId: number) => {
    if (confirm("제안을 거절하시겠습니까?")) {
      try {
        await deletePurchaseRequestApi(requestId);
        setToastMessage("제안을 거절했습니다");
        loadReceivedRequests(); // Refresh list
      } catch (error) {
        console.error("Failed to reject", error);
      }
    }
  };




  const fetchBidHistory = async () => {
    if (isNaN(clothesId)) return;

    try {
      const res = await getBidHistoryApi(clothesId, { size: 100 });
      setBidHistory(res.items || []);
    } catch (error) {
      console.error("Failed to fetch bid history", error);
    }
  };

  useEffect(() => {
    if (showBidHistoryModal) {
      fetchBidHistory();
    }
  }, [showBidHistoryModal, clothesId]);

  // Derived states
  const isOwner = product?.isOwner;

  const productImages = (() => {
    if (!product) return [];
    const result: { url: string; id?: number }[] = [];
    if (product.thumbnail) {
      result.push({ url: product.thumbnail, id: undefined });
    }
    if (product.images) {
      product.images.forEach(img => {
        if (img.imageUrl !== product.thumbnail) {
          result.push({ url: img.imageUrl, id: img.imageId });
        }
      });
    }
    return result;
  })();

  const handleDeleteImage = async (imageId: number) => {
    if (!confirm("정말 삭제하시겠습니까?")) return;
    try {
      await deleteAddedImageApi(clothesId, imageId);
      setToastMessage("이미지가 삭제되었습니다");
      loadProduct();
      // Adjust index if we deleted the last or current image
      if (currentImageIndex >= productImages.length - 1) {
        setCurrentImageIndex(Math.max(0, productImages.length - 2));
      }
    } catch (error) {
      console.error("Failed to delete image", error);
      setToastMessage("이미지 삭제 실패");
    }
  };
  // Normalize various possible backend representations (isBidding, is_bidding)
  const isAuction = Boolean(product?.isBidding ?? product?.is_bidding);

  const getTimeRemainingStr = (endTime?: string) => {
    if (!endTime) return null;
    const now = new Date();
    const end = new Date(endTime);
    const diff = end.getTime() - now.getTime();
    if (diff <= 0) return "종료됨";

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);

    if (days > 0) return `${days}일 ${hours}시간 ${minutes}분 ${seconds}초`;
    if (hours > 0) return `${hours}시간 ${minutes}분 ${seconds}초`;
    if (minutes > 0) return `${minutes}분 ${seconds}초`;
    return `${seconds}초`;
  };

  useEffect(() => {
    if (!product?.auctionEndAt || !isAuction) return;

    // Initial set
    setTimeRemaining(getTimeRemainingStr(product.auctionEndAt) || "");

    const interval = setInterval(() => {
      const remaining = getTimeRemainingStr(product.auctionEndAt);
      setTimeRemaining(remaining || "");
      if (remaining === "종료됨") {
        clearInterval(interval);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [product?.auctionEndAt, isAuction]);

  // Polling for product status updates (auction status, price, trading status, etc.)
  useEffect(() => {
    if (!product) return;

    const intervalId = setInterval(async () => {
      try {
        const newData = await getClothesDetailApi(clothesId);

        setProduct((prev) => {
          if (!prev) return null;

          // Check for significant changes
          const isPriceChanged = prev.currentBid !== newData.currentBid;
          const isBidCountChanged = prev.bidCount !== newData.bidCount;
          const isBidderCountChanged = prev.bidderCount !== newData.bidderCount;
          const isStatusChanged = prev.isBidding !== newData.isBidding;
          const isHighestBidderChanged = prev.isHighestBidder !== newData.isHighestBidder;
          const isTradingChanged = prev.isTrading !== newData.isTrading;
          const isAuctionEndChanged = prev.auctionEndAt !== newData.auctionEndAt;

          if (isPriceChanged || isBidCountChanged || isBidderCountChanged || isStatusChanged || isHighestBidderChanged || isTradingChanged || isAuctionEndChanged) {
            return {
              ...prev,
              currentBid: newData.currentBid,
              bidCount: newData.bidCount,
              bidderCount: newData.bidderCount,
              isBidding: newData.isBidding,
              is_bidding: newData.is_bidding,
              isHighestBidder: newData.isHighestBidder,
              isTrading: newData.isTrading,
              auctionEndAt: newData.auctionEndAt,
              minimumBid: newData.minimumBid,
              price: newData.price
            };
          }
          return prev;
        });
      } catch (error) {
        console.error("Polling failed", error);
      }
    }, 4000); // Poll every 4 seconds

    return () => clearInterval(intervalId);
  }, [product, clothesId]);

  // Helper to check if auction is closing within 1 hour
  const isClosingSoon = (endTime?: string) => {
    if (!endTime) return false;
    const now = new Date();
    const end = new Date(endTime);
    const diff = end.getTime() - now.getTime();
    const oneHourMs = 1000 * 60 * 60;
    return diff > 0 && diff <= oneHourMs;
  };

  const handleBack = () => {
    if (onClose) {
      onClose();
    } else if (window.history.state && window.history.state.idx > 0) {
      navigate(-1);
    } else {
      navigate("/home", { replace: true });
    }
  };

  // Prevent scroll when in modal mode
  useEffect(() => {
    if (onClose) {
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = "auto";
      };
    }
  }, [onClose]);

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
        <button onClick={() => navigate("/home", { replace: true })} className="mt-4 text-blue-500">홈으로 가기</button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white max-w-md mx-auto pb-28">
      {/* Header */}
      <div className="fixed top-0 left-0 right-0 bg-white z-50 max-w-md mx-auto border-b border-gray-100">
        <div className="flex items-center justify-between px-4 py-3">
          <button onClick={handleBack} className="w-10 h-10 flex items-center justify-center hover:bg-gray-50 rounded-full">
            <ChevronLeft className="w-6 h-6" />
          </button>
          <div className="flex items-center gap-2">
            <button onClick={handleWishlistToggle} className="h-10 min-w-[40px] px-1 flex flex-col items-center justify-center hover:bg-gray-50 rounded-full transition-colors">
              <Heart className={`w-5 h-5 ${isWishlisted ? "fill-[#F57F7A] text-[#F57F7A]" : "text-gray-600"}`} />
              <span className="text-[10px] text-gray-500 leading-none">{wishlistCount}</span>
            </button>
            {isOwner && (
              <>
                <button
                  onClick={() => {
                    if (isAuction || product?.isTrading) {
                      setToastMessage("경매 또는 거래 진행 중인 상품은 공개 상태를 변경할 수 없습니다");
                      return;
                    }
                    handleTogglePrivacy();
                  }}
                  className={`w-10 h-10 flex items-center justify-center rounded-full ${isAuction || product?.isTrading
                    ? 'text-gray-300 cursor-not-allowed'
                    : 'hover:bg-gray-50 text-gray-600'
                    }`}
                >
                  {isPrivate ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
                <button
                  onClick={() => {
                    if (product.isDeletable === false) {
                      setToastMessage("거래 또는 경매 진행 중인 상품은 수정할 수 없습니다");
                      return;
                    }
                    navigate(`/edit-product/${clothesId}`);
                  }}
                  className={`w-10 h-10 flex items-center justify-center rounded-full ${product.isDeletable === false ? 'text-gray-300 cursor-not-allowed' : 'hover:bg-gray-50 text-gray-600'}`}
                >
                  <Edit className="w-5 h-5" />
                </button>
                <button
                  onClick={() => {
                    if (product.isDeletable === false) {
                      setToastMessage("거래 또는 경매 진행 중인 상품은 삭제할 수 없습니다");
                      return;
                    }
                    handleDelete();
                  }}
                  className={`w-10 h-10 flex items-center justify-center rounded-full ${product.isDeletable === false ? 'text-gray-300 cursor-not-allowed' : 'hover:bg-gray-50 text-gray-600'}`}
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Image area */}
      <div className="pt-14">
        <div
          className="bg-white relative w-full overflow-hidden group/image"
          style={{ paddingBottom: '100%' }}
          onTouchStart={(e) => setTouchStart(e.targetTouches[0].clientX)}
          onTouchMove={(e) => setTouchEnd(e.targetTouches[0].clientX)}
          onTouchEnd={() => {
            if (!touchStart || !touchEnd) return;
            const distance = touchStart - touchEnd;
            const isLeftSwipe = distance > 50;
            const isRightSwipe = distance < -50;

            if (isLeftSwipe && currentImageIndex < productImages.length - 1) {
              setCurrentImageIndex(prev => prev + 1);
            }
            if (isRightSwipe && currentImageIndex > 0) {
              setCurrentImageIndex(prev => prev - 1);
            }

            // Reset
            setTouchStart(0);
            setTouchEnd(0);
          }}
        >
          <div className="absolute inset-0">
            <img src={productImages[currentImageIndex]?.url} alt="Product" className="w-full h-full object-cover transition-transform" />

            {/* Image Counter */}
            {productImages.length > 1 && (
              <div className="absolute bottom-4 right-4 bg-black/50 text-white px-3 py-1 rounded-full text-sm font-medium z-10">
                {currentImageIndex + 1} / {productImages.length}
              </div>
            )}

            {/* Navigation Arrows - Web Only (Hidden on mobile by default, shown on hover) */}
            {productImages.length > 1 && (
              <>
                {currentImageIndex > 0 && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setCurrentImageIndex(prev => prev - 1);
                    }}
                    className="absolute left-2 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/80 hover:bg-white rounded-full flex items-center justify-center shadow-md backdrop-blur-sm opacity-0 group-hover/image:opacity-100 transition-opacity md:opacity-0 md:group-hover/image:opacity-100 hidden md:flex"
                  >
                    <ChevronLeft className="w-6 h-6 text-gray-800" />
                  </button>
                )}

                {currentImageIndex < productImages.length - 1 && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setCurrentImageIndex(prev => prev + 1);
                    }}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/80 hover:bg-white rounded-full flex items-center justify-center shadow-md backdrop-blur-sm opacity-0 group-hover/image:opacity-100 transition-opacity md:opacity-0 md:group-hover/image:opacity-100 hidden md:flex"
                  >
                    <ChevronRight className="w-6 h-6 text-gray-800" />
                  </button>
                )}
              </>
            )}
          </div>
        </div>
        {(productImages.length > 1 || isOwner) && (
          <div className="relative group/thumbs mt-3">
            <div
              ref={thumbnailScrollRef}
              className="flex gap-2 overflow-x-auto scrollbar-hide snap-x py-1 -mx-4 px-4"
              style={{ WebkitOverflowScrolling: 'touch' }}
            >
              {isOwner && (
                <button
                  onClick={() => setIsActionSheetOpen(true)}
                  className="w-16 h-16 flex-shrink-0 rounded-lg overflow-hidden border border-gray-200 border-dashed flex items-center justify-center cursor-pointer hover:bg-gray-50 snap-start transition-colors"
                >
                  <Camera className="w-6 h-6 text-gray-400" />
                </button>
              )}
              {productImages.map((img, idx) => (
                <div key={idx} className="relative group/thumb-item flex-shrink-0">
                  <button
                    onClick={() => setCurrentImageIndex(idx)}
                    className={`w-16 h-16 rounded-lg overflow-hidden border-2 transition-all ${currentImageIndex === idx ? "border-[#54738C] ring-2 ring-[#54738C]/20" : "border-gray-200 opacity-70 hover:opacity-100"}`}
                  >
                    <img src={img.url} alt="thumb" className="w-full h-full object-cover" />
                  </button>
                  {isOwner && img.id && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteImage(img.id!);
                      }}
                      className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center text-white shadow-sm hover:bg-red-600 transition-colors z-10"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* Thumbnail Navigation Arrows - Web Only */}
            <button
              onClick={() => thumbnailScrollRef.current?.scrollBy({ left: -200, behavior: 'smooth' })}
              className="absolute left-0 top-1/2 -translate-y-1/2 w-8 h-8 bg-white/90 rounded-full flex items-center justify-center shadow-md opacity-0 group-hover/thumbs:opacity-100 transition-opacity hidden md:flex"
            >
              <ChevronLeft className="w-5 h-5 text-gray-700" />
            </button>
            <button
              onClick={() => thumbnailScrollRef.current?.scrollBy({ left: 200, behavior: 'smooth' })}
              className="absolute right-0 top-1/2 -translate-y-1/2 w-8 h-8 bg-white/90 rounded-full flex items-center justify-center shadow-md opacity-0 group-hover/thumbs:opacity-100 transition-opacity hidden md:flex"
            >
              <ChevronRight className="w-5 h-5 text-gray-700" />
            </button>
          </div>
        )}
      </div>
      <div className="border-b border-gray-200 mt-4 mx-4"></div>

      {/* Main content */}

      <div className="px-5 py-5">

        {/* Owner Info - Moved to Top */}
        <div
          className="flex items-center justify-between mb-4 pb-4 border-b border-gray-100 cursor-pointer"
          onClick={() => product.ownerId && navigate(`/closet/${product.ownerId}`)}
        >
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-gray-200 overflow-hidden flex-shrink-0 border border-gray-100">
              {ownerAvatar ? (
                <img src={ownerAvatar} alt={ownerNickname} className="w-full h-full object-cover object-top" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-400">
                  <span className="text-xl font-bold">{ownerNickname.slice(0, 1)}</span>
                </div>
              )}
            </div>
            <div>
              <div className="text-gray-900 font-bold text-lg">{ownerNickname || "알 수 없음"}</div>
              <div className="text-xs text-gray-500 flex items-center gap-1">
                <span>옷장 구경하기</span>
                <ChevronRight className="w-3 h-3" />
              </div>
            </div>
          </div>

          {(ownerHeight || ownerWeight) && (
            <div className="flex flex-col items-end justify-center">
              <div className="bg-gray-50 px-3 py-1 rounded-full border border-gray-100">
                <span className="text-[13px] font-bold text-[#54738C]">
                  {ownerHeight ? `${ownerHeight}cm` : ''}
                  {ownerHeight && ownerWeight ? ' · ' : ''}
                  {ownerWeight ? `${ownerWeight}kg` : ''}
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="mb-3">
          <div className="text-sm text-gray-500">{product.majorCategory} · {product.subCategory}</div>
          <div className="flex items-start justify-between mt-2">
            <h1 className="text-2xl font-extrabold text-gray-900 break-all">{product.productName}</h1>
          </div>
        </div>

        <div className="mb-4">
          {isAuction ? (
            <div
              className={`rounded-lg p-4 cursor-pointer transition-all ${isClosingSoon(product.auctionEndAt)
                ? "bg-[#FFF5F5] border-2 border-[#FF4842] shadow-md ring-2 ring-[#FF4842]/20"
                : "bg-[#F8FAFC] hover:bg-gray-100"
                }`}
              onClick={() => setShowBidHistoryModal(true)}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-1 bg-[#F57F7A] text-white text-xs font-semibold rounded">경매중</span>
                  {isClosingSoon(product.auctionEndAt) && (
                    <span className="px-2 py-1 bg-[#FF4842] text-white text-xs font-bold rounded shadow-md animate-pulse flex items-center gap-1">
                      <Flame size={12} fill="currentColor" />
                      마감 임박
                    </span>
                  )}
                </div>
                <span className="text-sm text-gray-500">{timeRemaining}</span>
              </div>
              <div className="flex items-baseline gap-2">
                <div className="text-sm text-gray-600">현재가</div>
                <div className="text-2xl font-extrabold text-[#54738C]">{product.currentBid?.toLocaleString() || product.minimumBid?.toLocaleString()}원</div>
              </div>
              <div className="text-sm text-gray-500 mt-1 flex items-center justify-between">
                <span>시작가 {product.minimumBid?.toLocaleString()}원 · {product.bidderCount || 0}명 입찰</span>
                <span className="text-xs text-[#54738C] font-medium underline">내역 보기</span>
              </div>
            </div>
          ) : (
            // Prefer displayPrice: sale price first, else purchased price
            (() => {
              const displayPrice = product.price ?? product.price;
              if (displayPrice && displayPrice > 0) {
                return (
                  <div>
                    {(product.price || product.isTrading) && (
                      <div className="text-xs text-gray-500 mb-0.5">판매 희망 가격</div>
                    )}
                    <div className="flex items-center gap-2 mb-1">
                      {product.isTrading && (
                        <span className="px-2 py-1 bg-gray-600 text-white text-xs font-semibold rounded shrink-0">
                          거래중
                        </span>
                      )}
                      <div className={`text-3xl font-extrabold ${product.isTrading ? 'text-gray-400' : 'text-gray-900'}`}>
                        {displayPrice.toLocaleString()}원
                      </div>
                    </div>
                    {product.isTrading && (
                      <p className="text-sm text-gray-500 mt-1">현재 거래가 진행 중인 상품입니다</p>
                    )}
                  </div>
                );
              }
              return <div className="text-lg font-medium text-gray-500">가격 정보 없음</div>;
            })()
          )}
        </div>

        <div className="mb-4 grid grid-cols-[90px_1fr] gap-3 text-sm">
          <div className="text-gray-500">사이즈</div>
          <div className="text-gray-900 text-right whitespace-normal break-words break-all">{product.size || '정보 없음'}</div>

          {isOwner && (
            <>
              <div className="text-gray-500">최초구매가</div>
              <div className="text-gray-900 text-right">{product.purchasePrice ? `${product.purchasePrice.toLocaleString()}원` : '-'}</div>
            </>
          )}

          <div className="text-gray-500">구매 일시</div>
          <div className="text-gray-900 text-right">{product.purchasedAt ? new Date(product.purchasedAt).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' }) : '-'}</div>
        </div>

        <div className="mb-6">
          <div className="flex flex-wrap gap-2">
            {product.styles && product.styles.length > 0 ? (
              product.styles.map((style, idx) => (
                <span key={idx} className="bg-gray-100 text-gray-600 px-3 py-1.5 rounded-full text-sm font-medium">
                  #{style}
                </span>
              ))
            ) : (
              <span className="text-sm text-gray-500"></span>
            )}
          </div>
        </div>

        {product.description && (
          <div className="mb-4">
            <div className="border border-gray-100 bg-gray-50/30 rounded-xl p-4">
              <div className="text-sm font-medium text-gray-700 mb-2">설명</div>
              <div className="text-gray-700 whitespace-pre-wrap text-sm break-all">{product.description}</div>
            </div>
          </div>
        )}


      </div>

      {/* Bottom Actions */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-6 py-4 max-w-md mx-auto z-50">
        <div className="flex items-center gap-3">
          {!isOwner ? (
            <>
              <button onClick={handleChat} className="flex-1 bg-white border-2 border-[#54738C] text-[#54738C] py-3 rounded-full font-bold">채팅하기</button>
              {isAuction ? (
                (() => {
                  const isAuctionEnded = timeRemaining === "종료됨";
                  const isDisabled = isAuctionEnded || !!product.isHighestBidder;
                  return (
                    <button
                      onClick={() => !isDisabled && setShowBidModal(true)}
                      disabled={isDisabled}
                      className={`flex-1 py-3 rounded-full font-bold transition-colors ${isDisabled
                        ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                        : 'bg-[#54738C] text-white hover:bg-[#435c70]'
                        }`}
                    >
                      {isAuctionEnded ? '경매 종료' : product.isHighestBidder ? '최고가 입찰중' : '입찰하기'}
                    </button>
                  );
                })()
              ) : (
                <button
                  onClick={() => !product.isTrading && setShowOfferModal(true)}
                  disabled={!!product.isTrading}
                  className={`flex-1 py-3 rounded-full font-bold transition-colors ${product.isTrading
                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    : 'bg-[#54738C] text-white hover:bg-[#435c70]'
                    }`}
                >
                  {product.isTrading ? '거래 진행 중' : '구매요청'}
                </button>
              )}
            </>
          ) : (
            <div className="w-full">
              {product.isTrading ? (
                <div className="w-full py-3 bg-gray-100 text-gray-500 rounded-full font-bold text-center text-sm border border-gray-200">
                  거래 진행 중
                </div>
              ) : !isAuction && receivedRequests.length > 0 ? (
                <button
                  onClick={() => setShowOffersListModal(true)}
                  className="w-full py-3 bg-[#F57F7A] text-white rounded-full font-bold flex items-center justify-center gap-2 shadow-lg active:scale-95 transition-all animate-bounce-subtle"
                >
                  <Bell className="w-5 h-5" />
                  <span>구매 요청 확인 ({receivedRequests.length})</span>
                </button>
              ) : (
                <div className="w-full py-3 bg-gray-50 text-gray-400 rounded-full font-medium text-center text-sm border border-gray-100">
                  받은 제안이 없습니다
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Purchase Request Modal */}
      <OfferModal
        isOpen={showOfferModal}
        onClose={() => setShowOfferModal(false)}
        onSubmit={handleSubmitOffer}
      />

      {/* 구매 요청 내역 모달 (분리 컴포넌트) */}
      <OffersListModal
        isOpen={showOffersListModal}
        onClose={() => setShowOffersListModal(false)}
        offers={receivedRequests}
        onAccept={handleAcceptOffer}
        onReject={handleRejectOffer}
      />

      {/* 거래 방식 선택 모달 */}
      {showTradeTypeModal && (
        <TradeTypeModal
          isOpen={showTradeTypeModal}
          onClose={() => {
            setShowTradeTypeModal(false);
            setShowOffersListModal(true);
          }}
          offerPrice={selectedOfferPrice}
          onDirectTrade={handleDirectTrade}
          onAuction={handleSelectAuction}
        />
      )}

      {/* 경매 등록 모달 */}
      <AuctionRegisterModal
        isOpen={showAuctionModal}
        onClose={() => setShowAuctionModal(false)}
        minimumBid={parseInt(auctionData.minimumBid)}
        onSubmit={handleSubmitAuction}
      />

      {/* 입찰 모달 */}
      <BidModal
        isOpen={showBidModal}
        onClose={() => setShowBidModal(false)}
        currentPrice={product.currentBid || product.minimumBid || 0}
        onSubmit={handleSubmitBid}
        isHighestBidder={!!product.isHighestBidder}
      />

      {/* 입찰 내역 모달 */}
      <BidHistoryModal
        isOpen={showBidHistoryModal}
        onClose={() => setShowBidHistoryModal(false)}
        bids={bidHistory.map(b => ({
          bidder: b.bidderNickname,
          bidPrice: b.bidPrice,
          time: new Date(b.createdAt).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })
        }))}
        currentPrice={product.currentBid || product.minimumBid || 0}
        minimumBid={product.minimumBid || 0}
        bidCount={product.bidCount || 0}
      />

      {/* 즉시거래 확인 모달 - 채팅방 이동 여부 */}
      {showTradeConfirmModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6">
            <div className="flex flex-col items-center text-center">
              <div className="w-16 h-16 bg-green-50 rounded-full flex items-center justify-center mb-4">
                <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">거래가 진행됩니다</h3>
              <p className="text-sm text-gray-600 mb-6">
                채팅방으로 이동하시겠습니까?
              </p>
              <div className="flex gap-3 w-full">
                <button
                  onClick={handleSkipChat}
                  className="flex-1 py-3 border border-gray-300 rounded-xl font-medium text-gray-700 hover:bg-gray-50"
                >
                  아니오
                </button>
                <button
                  onClick={handleGoToChat}
                  className="flex-1 py-3 bg-[#54738C] text-white rounded-xl font-medium hover:bg-[#435c70]"
                >
                  예
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 거래 안내 모달 */}
      {showTradeInfoModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6">
            <div className="flex flex-col items-center text-center">
              <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mb-4">
                <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">안내</h3>
              <p className="text-sm text-gray-600 mb-6">
                거래 내역은 판매내역에서<br />확인하실 수 있습니다.
              </p>
              <button
                onClick={handleCloseTradeInfo}
                className="w-full py-3 bg-[#54738C] text-white rounded-xl font-medium hover:bg-[#435c70]"
              >
                확인
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {
        toastMessage && (
          <div className="fixed bottom-24 left-1/2 transform -translate-x-1/2 px-6 py-3 bg-gray-800/90 text-white rounded-full text-sm font-medium shadow-lg z-50 animate-fade-in-up transition-opacity duration-300">
            {toastMessage}
          </div>
        )
      }
      <ImageActionSheet
        open={isActionSheetOpen}
        onClose={() => setIsActionSheetOpen(false)}
        onSelectCamera={selectCamera}
        onSelectGallery={selectGallery}
      />

      {/* Hidden Inputs */}
      {renderInputs()}

    </div>
  );
}
