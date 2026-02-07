import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { useSelector } from "react-redux";
import { X, RotateCcw, Sparkles, ExternalLink, History, ChevronDown, ChevronUp, Pin, Trash2, RefreshCcw, Ban, Loader2 } from "lucide-react";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import FloatingChatButton from "@/components/FloatingChatButton";
import { getClothesDetailApi, searchPublicClothesApi } from "@/api/clothes";
import { createFittingJobApi, getFittingJobStatusApi, getFittingHistoryApi, getActiveFittingJobApi } from "@/api/fitting";
import { getCategoriesApi } from "@/api/metadata";
import { getUserProfileApi } from "@/api/user";
import type { RootState } from "@/store";
import type { FittingJobStatus, FittingJobResponse, FittingPart, FittingProduct } from "@/types/fitting";
import type { CategoryResponse } from "@/types/metadata";
import ClothingSelectModal from "@/components/ClothingSelectModal";
import ClothesDetail from "./ClothesDetail";


// Avatar Loading Overlay (non-blocking, avatar area only)
const AvatarLoadingOverlay = ({ status }: { status: FittingJobStatus }) => {
  const messages = {
    PENDING: "준비 중...",
    PROCESSING: "피팅 중...",
    COMPLETED: "완료!",
    FAILED: "실패",
  };

  return (
    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-white/90 backdrop-blur-sm rounded-[24px]">
      <div className="relative mb-4">
        <div className="w-16 h-16 rounded-full border-4 border-[#54738C] border-t-transparent animate-spin"></div>
        <div className="absolute inset-0 flex items-center justify-center">
          <Sparkles className="w-6 h-6 text-[#54738C] animate-pulse" />
        </div>
      </div>
      <p className="text-sm font-semibold text-gray-700">{messages[status]}</p>
      <p className="text-xs text-gray-500 mt-1">약 1분 소요</p>
    </div>
  );
};

// History Modal Component
const HistoryModal = ({
  isOpen,
  onClose,
  historyItems,
  onSelectItem,
}: {
  isOpen: boolean;
  onClose: () => void;
  historyItems: FittingJobResponse[];
  onSelectItem: (job: FittingJobResponse) => void;
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const startYRef = useRef(0);
  const startExpandedRef = useRef(false);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    setIsDragging(true);
    startYRef.current = e.clientY;
    startExpandedRef.current = isExpanded;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    setIsDragging(false);
    const diff = startYRef.current - e.clientY;

    // Drag up (diff > 50) = expand, Drag down (diff < -50) = collapse
    if (diff > 50 && !startExpandedRef.current) {
      setIsExpanded(true);
    } else if (diff < -50 && startExpandedRef.current) {
      setIsExpanded(false);
    }

    e.currentTarget.releasePointerCapture(e.pointerId);
  };

  if (!isOpen) return null;

  const completedItems = historyItems.filter(item => item.status === "COMPLETED" && item.resultImageUrl);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
      <div
        className={`relative w-full max-w-md bg-white rounded-t-3xl shadow-2xl transition-all ${isDragging ? '' : 'duration-300'} ${isExpanded ? "h-[80vh]" : "h-[50vh]"}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Draggable Handle */}
        <div
          className="flex justify-center pt-3 pb-2 cursor-grab active:cursor-grabbing touch-none"
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
        >
          <div className="w-10 h-1 bg-gray-300 rounded-full" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 pb-3 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-900">피팅 이력</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 overflow-y-auto" style={{ height: "calc(100% - 80px)" }}>
          {completedItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-gray-400">
              <History size={48} className="mb-3 opacity-50" />
              <p className="text-sm">아직 피팅 이력이 없습니다</p>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-3">
              {completedItems.map((item) => (
                <button
                  key={item.jobId}
                  onClick={() => {
                    onSelectItem(item);
                    onClose();
                  }}
                  className="aspect-[2/3] bg-gray-100 rounded-xl overflow-hidden hover:ring-2 hover:ring-[#54738C] transition-all"
                >
                  <img
                    src={item.resultImageUrl!}
                    alt={`Fitting ${item.jobId}`}
                    className="w-full h-full object-cover object-top"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );

};

// Item Options Modal (Bottom Sheet - Mobile Friendly)
const ItemOptionsModal = ({
  isOpen,
  onClose,
  item,
  partName,
  isPinned,
  onAction
}: {
  isOpen: boolean;
  onClose: () => void;
  item: FittingProduct | null;
  partName: string;
  isPinned: boolean;
  onAction: (action: 'CHANGE' | 'PIN' | 'REMOVE') => void;
}) => {
  if (!isOpen || !item) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
      <div
        className="relative w-full max-w-md bg-white rounded-t-3xl shadow-2xl p-6 animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Item Preview */}
        <div className="flex gap-4 mb-6">
          <div className="w-20 h-20 bg-gray-50 rounded-xl overflow-hidden shadow-sm flex-shrink-0 border border-gray-100">
            <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
          </div>
          <div className="flex-1 overflow-hidden flex flex-col justify-center">
            <p className="text-sm text-gray-500 mb-1">{partName}</p>
            <h3 className="text-base font-bold text-gray-900 truncate">{item.name}</h3>
            <p className="text-sm font-semibold text-gray-900 mt-1">{(item.price || 0).toLocaleString()}원</p>
          </div>
        </div>

        {/* Actions Grid */}
        <div className="grid grid-cols-3 gap-3 mb-2">
          <button
            onClick={() => { onAction('CHANGE'); onClose(); }}
            className="flex flex-col items-center justify-center gap-2 p-4 bg-gray-50 rounded-2xl hover:bg-gray-100 transition-colors"
          >
            <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-sm text-gray-700 border border-gray-100">
              <RefreshCcw size={20} />
            </div>
            <span className="text-xs font-medium text-gray-700">바꾸기</span>
          </button>

          <button
            onClick={() => { onAction('PIN'); onClose(); }}
            className={`flex flex-col items-center justify-center gap-2 p-4 rounded-2xl transition-colors ${isPinned ? 'bg-[#54738C]/10' : 'bg-gray-50 hover:bg-gray-100'
              }`}
          >
            <div className={`w-10 h-10 rounded-full flex items-center justify-center shadow-sm border border-gray-100 ${isPinned ? 'bg-[#54738C] text-white border-[#54738C]' : 'bg-white text-gray-700'
              }`}>
              <Pin size={20} fill={isPinned ? "currentColor" : "none"} />
            </div>
            <span className={`text-xs font-medium ${isPinned ? 'text-[#54738C]' : 'text-gray-700'}`}>
              {isPinned ? '고정됨' : '고정하기'}
            </span>
          </button>

          <button
            onClick={() => { onAction('REMOVE'); onClose(); }}
            className="flex flex-col items-center justify-center gap-2 p-4 bg-gray-50 rounded-2xl hover:bg-red-50 transition-colors group"
          >
            <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-sm text-gray-700 border border-gray-100 group-hover:border-red-100 group-hover:text-red-500">
              <Trash2 size={20} />
            </div>
            <span className="text-xs font-medium text-gray-700 group-hover:text-red-500">빼기</span>
          </button>
        </div>

        <button
          onClick={onClose}
          className="w-full py-4 text-center text-gray-400 font-medium hover:text-gray-600 transition-colors"
        >
          닫기
        </button>
      </div>
    </div>
  );
};

// Polling Configuration
const POLLING_INTERVAL = 3000; // 3초마다 상태 확인
const MAX_POLLING_ATTEMPTS = 60; // 최대 3분 (3초 * 60)

// Helper function to map backend category to FittingPart
const mapCategoryToPart = (category: string | null): FittingPart | null => {
  if (!category) return null;
  const c = category.toLowerCase();

  // 아우터 (Major: 6)
  if (c.includes('아우터') || c.includes('outer') || c.includes('자켓') || c.includes('코트') ||
    c.includes('패딩') || c.includes('점퍼') || c.includes('재킷') || c.includes('무스탕') ||
    c.includes('베스트') || c.includes('블루종') || c.includes('카디건') || c.includes('플리스') ||
    c.includes('집업') || c.includes('뽀글이') || c.includes('라이더스')) return 'outer';

  // 상의 (Major: 3)
  if (c.includes('상의') || c.includes('top') || c.includes('티셔츠') || c.includes('셔츠') ||
    c.includes('니트') || c.includes('스웨터') || c.includes('맨투맨') || c.includes('블라우스') ||
    c.includes('후드') || c.includes('피케') || c.includes('카라') || c.includes('브라탑') ||
    c.includes('유니폼') || c.includes('반소매') || c.includes('긴소매') || c.includes('민소매') ||
    c.includes('나시')) return 'top';

  // 바지 (Major: 2)
  if (c.includes('하의') || c.includes('바지') || c.includes('bottom') || c.includes('팬츠') ||
    c.includes('슬랙스') || c.includes('청바지') || c.includes('데님') || c.includes('레깅스') ||
    c.includes('조거') || c.includes('트레이닝') || c.includes('오버롤') || c.includes('점프') ||
    c.includes('숏 팬츠') || c.includes('숏팬츠') || c.includes('코튼')) return 'bottom';

  // 원피스/스커트 (Major: 7)
  if (c.includes('원피스') || c.includes('스커트') || c.includes('dress') || c.includes('onepiece') ||
    c.includes('맥시') || c.includes('미니') || c.includes('미디')) return 'onepiece';

  // 신발 (Major: 5)
  if (c.includes('신발') || c.includes('shoes') || c.includes('스니커즈') || c.includes('부츠') ||
    c.includes('워커') || c.includes('샌들') || c.includes('슬리퍼') || c.includes('구두') ||
    c.includes('스포츠화') || c.includes('라이프스타일화') || c.includes('패딩 신발') ||
    c.includes('신발용품')) return 'shoes';

  // 가방 (Major: 1)
  if (c.includes('가방') || c.includes('bag') || c.includes('백팩') || c.includes('백') ||
    c.includes('토트') || c.includes('숄더') || c.includes('클러치') || c.includes('크로스') ||
    c.includes('메신저') || c.includes('파우치') || c.includes('에코백') || c.includes('캐리어') ||
    c.includes('지갑') || c.includes('더플') || c.includes('보스턴') || c.includes('브리프케이스') ||
    c.includes('웨이스트')) return 'bag';

  // 소품 (Major: 4)
  if (c.includes('소품') || c.includes('acc') || c.includes('악세서리') || c.includes('액세') ||
    c.includes('모자') || c.includes('양말') || c.includes('머플러') || c.includes('벨트') ||
    c.includes('선글라스') || c.includes('안경') || c.includes('시계') || c.includes('주얼리') ||
    c.includes('레그웨어')) return 'acc';

  console.warn(`Unknown category: ${category}`);
  return null;
};

export default function VirtualFitting() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const userId = useSelector((state: RootState) => state.auth?.userId ?? 1);

  // State
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [selectedClothes, setSelectedClothes] = useState<Record<FittingPart, FittingProduct | null>>({
    outer: null, top: null, bottom: null, onepiece: null, shoes: null, bag: null, acc: null
  });
  const [pinnedItems, setPinnedItems] = useState<Record<FittingPart, boolean>>({
    outer: false, top: false, bottom: false, onepiece: false, shoes: false, bag: false, acc: false
  });
  const [excludedParts, setExcludedParts] = useState<Record<FittingPart, boolean>>({
    outer: false, top: false, bottom: false, onepiece: false, shoes: false, bag: false, acc: false
  });
  const [isProcessing, setIsProcessing] = useState(false);
  const [isRandomizing, setIsRandomizing] = useState(false);
  const [jobStatus, setJobStatus] = useState<FittingJobStatus | null>(null);
  const [fittingResultUrl, setFittingResultUrl] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState("");
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [historyItems, setHistoryItems] = useState<FittingJobResponse[]>([]);
  const [isInitialized, setIsInitialized] = useState(false);
  const [showImagePreview, setShowImagePreview] = useState(false);
  const [isItemsExpanded, setIsItemsExpanded] = useState(false);

  // Clothing Selector Modal State
  const [selectorTarget, setSelectorTarget] = useState<FittingPart | null>(null);
  const [itemOptionsTarget, setItemOptionsTarget] = useState<FittingPart | null>(null);
  const [viewingProductId, setViewingProductId] = useState<number | null>(null);

  // Dynamic Category IDs
  const [categoryIds, setCategoryIds] = useState<Record<FittingPart, number>>({
    outer: 0, top: 0, bottom: 0, onepiece: 0, shoes: 0, bag: 0, acc: 0
  });
  const [allCategories, setAllCategories] = useState<CategoryResponse[]>([]);

  // Polling refs
  const pollingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pollingAttemptsRef = useRef(0);

  // Cleanup polling on unmount
  useEffect(() => {
    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => {
        setToastMessage("");
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  // Load Categories
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const cats = await getCategoriesApi();
        setAllCategories(cats);
        const map: Record<FittingPart, number> = {
          outer: 0, top: 0, bottom: 0, onepiece: 0, shoes: 0, bag: 0, acc: 0
        };
        cats.forEach(c => {
          if (c.name === '아우터') map.outer = c.id;
          if (c.name === '상의') map.top = c.id;
          if (c.name === '바지') map.bottom = c.id;
          if (c.name === '원피스/스커트') map.onepiece = c.id;
          if (c.name === '신발') map.shoes = c.id;
          if (c.name === '가방') map.bag = c.id;
          if (c.name === '소품') map.acc = c.id;
        });
        setCategoryIds(map);
      } catch (e) {
        console.error("Failed to load categories", e);
      }
    };
    fetchCategories();
  }, []);

  const getCategoryName = (p: FittingPart) => {
    if (p === 'outer') return '아우터';
    if (p === 'top') return '상의';
    if (p === 'bottom') return '바지';
    if (p === 'onepiece') return '원피스/스커트';
    if (p === 'shoes') return '신발';
    if (p === 'bag') return '가방';
    return '소품';
  };

  // Normalize various possible API field names for product items
  const normalizeApiItem = (it: any) => {
    const id = it.clothesId ?? it.id ?? it.usedItemId ?? null;
    const name = it.productName ?? it.product_name ?? it.name ?? it.title ?? '';
    const imageUrl = it.imageUrl ?? it.image_url ?? it.thumbnail ?? it.image ?? '';
    const price = it.price ?? it.purchasePrice ?? it.purchase_price ?? it.purchasedPrice ?? 0;
    return { id, name, imageUrl, price };
  };

  // Load Initial State (Params > SessionStorage > Default)
  useEffect(() => {
    const loadState = async () => {
      // 0. Check jobId param (from notification)
      const jobIdParam = searchParams.get('jobId');
      if (jobIdParam) {
        try {
          const job = await getFittingJobStatusApi(Number(jobIdParam));
          if (job && job.status === "COMPLETED" && job.resultImageUrl) {
            // Set the result image
            setFittingResultUrl(job.resultImageUrl);

            // Populate selected clothes from job (same as history modal)
            if (job.clothes && job.clothes.length > 0) {
              const newSelected: Record<FittingPart, FittingProduct | null> = {
                outer: null, top: null, bottom: null, onepiece: null, shoes: null, bag: null, acc: null
              };
              await Promise.all(job.clothes.map(async (c) => {
                try {
                  const detail = await getClothesDetailApi(c.clothesId);
                  if (detail) {
                    const part = mapCategoryToPart(detail.majorCategory);
                    if (part) {
                      newSelected[part] = {
                        id: c.clothesId,
                        name: detail.productName,
                        imageUrl: detail.thumbnail || detail.images?.[0]?.imageUrl || '',
                        price: detail.price ?? 0,
                        categoryName: getCategoryName(part)
                      };
                    }
                  }
                } catch (e) {
                  console.error(`Failed to load detail for clothesId: ${c.clothesId}`, e);
                }
              }));
              setSelectedClothes(newSelected);
            }
            setIsInitialized(true);
            return;
          }
        } catch (e) {
          console.error("Failed to load job from jobId param", e);
        }
      }

      // 1. Check URL Params (clothes IDs)
      const paramIds: Partial<Record<FittingPart, string | null>> = {
        outer: searchParams.get('outerId'),
        top: searchParams.get('topId'),
        bottom: searchParams.get('bottomId'),
        onepiece: searchParams.get('onepieceId'),
        shoes: searchParams.get('shoesId'),
        bag: searchParams.get('bagId'),
        acc: searchParams.get('accId'),
      };

      const hasParams = Object.values(paramIds).some(id => id !== null);

      if (hasParams) {
        // Load from Params
        const newSelected = { ...selectedClothes };

        await Promise.all((Object.keys(paramIds) as FittingPart[]).map(async (key) => {
          const id = paramIds[key];
          if (id) {
            try {
              const detail = await getClothesDetailApi(Number(id));
              if (detail) {
                newSelected[key] = {
                  id: Number(id),
                  name: detail.productName,
                  imageUrl: detail.thumbnail || detail.images?.[0]?.imageUrl || '',
                  price: detail.price,
                  categoryName: getCategoryName(key)
                };
              }
            } catch (e) {
              console.error(`Failed to load detail for ${key}: ${id}`, e);
            }
          }
        }));
        setSelectedClothes(newSelected);
      } else {
        // 2. Load from SessionStorage if no params
        const storageKey = `virtualFittingState_${userId}`;
        const saved = sessionStorage.getItem(storageKey);
        if (saved) {
          try {
            const parsed = JSON.parse(saved);
            let restoredClothes = parsed.selectedClothes || { outer: null, top: null, bottom: null, onepiece: null, shoes: null, bag: null, acc: null };

            // Refresh details for all selected items to ensure price/name are up-to-date
            const updatedClothes = { ...restoredClothes };
            await Promise.all((Object.keys(updatedClothes) as FittingPart[]).map(async (key) => {
              const item = updatedClothes[key];
              if (item?.id) {
                try {
                  const detail = await getClothesDetailApi(item.id);
                  if (detail) {
                    updatedClothes[key] = {
                      ...item,
                      name: detail.productName,
                      price: detail.price ?? 0,
                      imageUrl: detail.thumbnail || detail.images?.[0]?.imageUrl || item.imageUrl
                    };
                  }
                } catch (e) {
                  // If item deleted or error, keep old data or set to null? 
                  // Keeping old data is safer to avoid UI jumping, but maybe user deleted it.
                  console.warn(`Failed to refresh detail for ${key}`, e);
                }
              }
            }));

            setSelectedClothes(updatedClothes);

            if (parsed.pinnedItems) setPinnedItems(parsed.pinnedItems);
            else setPinnedItems({ outer: false, top: false, bottom: false, onepiece: false, shoes: false, bag: false, acc: false });

            if (parsed.excludedParts) setExcludedParts(parsed.excludedParts);
            else setExcludedParts({ outer: false, top: false, bottom: false, onepiece: false, shoes: false, bag: false, acc: false });

            // fittingResultUrl은 복원하지 않음 - 항상 현재 아바타 표시
            setFittingResultUrl(null);
          } catch (e) {
            console.error("Failed to parse or refresh saved state", e);
          }
        } else {
          // No saved state for this user -> Reset to default
          setSelectedClothes({ outer: null, top: null, bottom: null, onepiece: null, shoes: null, bag: null, acc: null });
          setPinnedItems({ outer: false, top: false, bottom: false, onepiece: false, shoes: false, bag: false, acc: false });
          setExcludedParts({ outer: false, top: false, bottom: false, onepiece: false, shoes: false, bag: false, acc: false });
          setFittingResultUrl(null);
        }
      }
      setIsInitialized(true);
    };

    loadState();
  }, [searchParams, userId]);

  // Save State to SessionStorage on Change
  useEffect(() => {
    if (!isInitialized) return;
    const storageKey = `virtualFittingState_${userId}`;
    const state = {
      selectedClothes,
      pinnedItems,
      excludedParts
      // fittingResultUrl은 저장하지 않음 - 페이지 접속 시 항상 현재 아바타 표시
    };
    sessionStorage.setItem(storageKey, JSON.stringify(state));
  }, [selectedClothes, pinnedItems, excludedParts, isInitialized, userId]);

  // Fetch User Avatar
  useEffect(() => {
    if (userId) {
      getUserProfileApi(userId)
        .then(res => {
          if (res.avatarUrl) setAvatarUrl(`${res.avatarUrl}?t=${Date.now()}`);
        })
        .catch(e => console.error("Avatar load failed", e));
    }
  }, [userId]);

  // Polling function
  const pollJobStatus = useCallback(async (jobId: number) => {
    try {
      const response = await getFittingJobStatusApi(jobId);
      setJobStatus(response.status);

      if (response.status === "COMPLETED") {
        if (pollingIntervalRef.current) {
          clearInterval(pollingIntervalRef.current);
          pollingIntervalRef.current = null;
        }
        setFittingResultUrl(response.resultImageUrl);
        setIsProcessing(false);
        setJobStatus(null);
        pollingAttemptsRef.current = 0;
      } else if (response.status === "FAILED") {
        if (pollingIntervalRef.current) {
          clearInterval(pollingIntervalRef.current);
          pollingIntervalRef.current = null;
        }
        setToastMessage(response.errorMessage || "피팅에 실패했습니다.");
        setIsProcessing(false);
        setJobStatus(null);
        pollingAttemptsRef.current = 0;
      } else {
        pollingAttemptsRef.current += 1;
        if (pollingAttemptsRef.current >= MAX_POLLING_ATTEMPTS) {
          if (pollingIntervalRef.current) {
            clearInterval(pollingIntervalRef.current);
            pollingIntervalRef.current = null;
          }
          setToastMessage("작업 시간이 초과되었습니다. 다시 시도해주세요.");
          setIsProcessing(false);
          setJobStatus(null);
          pollingAttemptsRef.current = 0;
        }
      }
    } catch (e) {
      console.error("Polling failed", e);
      pollingAttemptsRef.current += 1;
      if (pollingAttemptsRef.current >= MAX_POLLING_ATTEMPTS) {
        if (pollingIntervalRef.current) {
          clearInterval(pollingIntervalRef.current);
          pollingIntervalRef.current = null;
        }
        setToastMessage("상태 확인에 실패했습니다. 다시 시도해주세요.");
        setIsProcessing(false);
        setJobStatus(null);
        pollingAttemptsRef.current = 0;
      }
    }
  }, []);

  // Restore active job on mount (페이지 재진입 시 진행 중인 작업 복원)
  useEffect(() => {
    const checkActiveJob = async () => {
      try {
        const activeJob = await getActiveFittingJobApi();
        if (activeJob && (activeJob.status === "PENDING" || activeJob.status === "PROCESSING")) {
          setIsProcessing(true);
          setJobStatus(activeJob.status);
          pollingAttemptsRef.current = 0;

          // Start polling for the active job
          pollJobStatus(activeJob.jobId);
          pollingIntervalRef.current = setInterval(() => {
            pollJobStatus(activeJob.jobId);
          }, POLLING_INTERVAL);
        }
      } catch (e) {
        // 로그인 안된 경우나 에러는 무시
        console.debug("No active job found", e);
      }
    };
    checkActiveJob();
  }, [pollJobStatus]);

  const handleRemoveItem = (part: FittingPart) => {
    if (pinnedItems[part]) {
      setToastMessage("핀 고정된 아이템은 삭제할 수 없습니다.");
      return;
    }
    setSelectedClothes(prev => ({ ...prev, [part]: null }));
  };

  const togglePin = (part: FittingPart) => {
    if (!selectedClothes[part]) return;
    setPinnedItems(prev => ({ ...prev, [part]: !prev[part] }));
  };

  const toggleExclude = (part: FittingPart) => {
    setExcludedParts(prev => ({ ...prev, [part]: !prev[part] }));
  };

  const handleReset = () => {
    // Stop polling
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
    }
    // Reset only unpinned items
    setSelectedClothes(prev => {
      const next = { ...prev };
      (Object.keys(prev) as FittingPart[]).forEach(key => {
        if (!pinnedItems[key]) {
          next[key] = null;
        }
      });
      return next;
    });
    setFittingResultUrl(null);
    setIsProcessing(false);
    setJobStatus(null);
    pollingAttemptsRef.current = 0;
    navigate('/virtual-fitting');
  };

  const handleRandom = async () => {
    try {
      const parts = ([
        { key: 'outer', majorId: categoryIds.outer },
        { key: 'top', majorId: categoryIds.top },
        { key: 'bottom', majorId: categoryIds.bottom },
        { key: 'onepiece', majorId: categoryIds.onepiece },
        { key: 'shoes', majorId: categoryIds.shoes },
        { key: 'bag', majorId: categoryIds.bag },
        { key: 'acc', majorId: categoryIds.acc },
      ] as { key: FittingPart; majorId: number }[]).filter(p => p.majorId !== 0);

      if (parts.length === 0) {
        return;
      }

      setIsRandomizing(true);

      const newSelected = { ...selectedClothes };
      let hasUpdates = false;

      await Promise.all(parts.map(async ({ key, majorId }) => {
        // Skip if pinned or excluded
        if (pinnedItems[key]) return;
        if (excludedParts[key]) return;

        try {
          const metaRes = await searchPublicClothesApi({ majorCategory: majorId, page: 0, limit: 1 });
          const totalPages = metaRes.totalPages ?? 0;

          if (totalPages <= 0) {
            const res = await searchPublicClothesApi({ majorCategory: majorId, page: 0, limit: 50 });
            if (res.items && res.items.length > 0) {
              const randomItem = res.items[Math.floor(Math.random() * res.items.length)];
              const norm = normalizeApiItem(randomItem);
              let detailName = norm.name;
              let detailPrice = norm.price;
              let detailImage = norm.imageUrl;

              if (norm.id) {
                try {
                  const detail = await getClothesDetailApi(Number(norm.id));
                  detailName = detail.productName;
                  detailPrice = detail.price ?? 0;
                  detailImage = detail.thumbnail || detail.images?.[0]?.imageUrl || detailImage;
                } catch (e) {
                  // ignore detail fetch fail
                }
              }

              newSelected[key] = {
                id: Number(norm.id) || randomItem.clothesId || 0,
                name: detailName || '상품명 없음',
                imageUrl: detailImage || '',
                price: detailPrice || 0,
                categoryName: getCategoryName(key)
              };
              hasUpdates = true;
            }
            return;
          }

          let picked = false;
          for (let attempt = 0; attempt < 3; attempt += 1) {
            const randomPage = Math.floor(Math.random() * totalPages);
            try {
              const res = await searchPublicClothesApi({ majorCategory: majorId, page: randomPage, limit: 50 });
              if (res.items && res.items.length > 0) {
                const randomItem = res.items[Math.floor(Math.random() * res.items.length)];
                const norm = normalizeApiItem(randomItem);
                let detailName = norm.name;
                let detailPrice = norm.price;
                let detailImage = norm.imageUrl;

                if (norm.id) {
                  try {
                    const detail = await getClothesDetailApi(Number(norm.id));
                    detailName = detail.productName;
                    detailPrice = detail.price ?? 0;
                    detailImage = detail.thumbnail || detail.images?.[0]?.imageUrl || detailImage;
                  } catch (e) {
                    // ignore detail fetch fail
                  }
                }

                newSelected[key] = {
                  id: Number(norm.id) || randomItem.clothesId || 0,
                  name: detailName || '상품명 없음',
                  imageUrl: detailImage || '',
                  price: detailPrice || 0,
                  categoryName: getCategoryName(key)
                };
                picked = true;
                hasUpdates = true;
                break;
              }
            } catch (e) {
              console.error(`Random page fetch failed for ${key} on page ${randomPage}`, e);
            }
          }

          if (!picked) {
            const res = await searchPublicClothesApi({ majorCategory: majorId, page: 0, limit: 50 });
            if (res.items && res.items.length > 0) {
              const randomItem = res.items[Math.floor(Math.random() * res.items.length)];
              const norm = normalizeApiItem(randomItem);
              let detailName = norm.name;
              let detailPrice = norm.price;
              let detailImage = norm.imageUrl;

              if (norm.id) {
                try {
                  const detail = await getClothesDetailApi(Number(norm.id));
                  detailName = detail.productName;
                  detailPrice = detail.price ?? 0;
                  detailImage = detail.thumbnail || detail.images?.[0]?.imageUrl || detailImage;
                } catch (e) {
                  // ignore detail fetch fail
                }
              }

              newSelected[key] = {
                id: Number(norm.id) || randomItem.clothesId || 0,
                name: detailName || '상품명 없음',
                imageUrl: detailImage || '',
                price: detailPrice || 0,
                categoryName: getCategoryName(key)
              };
              hasUpdates = true;
            }
          }
        } catch (e) {
          console.error(`Random fetch failed for ${key}`, e);
        }
      }));

      if (hasUpdates) {
        setSelectedClothes(newSelected);
      } else {
        setToastMessage("추천할 아이템을 찾지 못했습니다.");
      }
    } catch (e) {
      console.error("Random generation failed", e);
      setToastMessage("랜덤 추천에 실패했습니다.");
    } finally {
      setIsRandomizing(false);
    }
  };

  const handleSimulate = async () => {
    const clothesIds = Object.values(selectedClothes)
      .filter((item): item is FittingProduct => item !== null)
      .map(item => item.id);

    const token = localStorage.getItem("accessToken");
    if (!token) {
      setToastMessage("로그인이 필요합니다.");
      navigate("/login");
      return;
    }

    if (clothesIds.length === 0) {
      setToastMessage("최소 한 개의 아이템을 선택해주세요.");
      return;
    }

    setIsProcessing(true);
    setJobStatus("PENDING");
    pollingAttemptsRef.current = 0;

    try {
      const jobResponse = await createFittingJobApi({ clothesIds });
      const jobId = jobResponse.jobId;

      pollJobStatus(jobId);
      pollingIntervalRef.current = setInterval(() => {
        pollJobStatus(jobId);
      }, POLLING_INTERVAL);

    } catch (e) {
      console.error("Job creation failed", e);
      setToastMessage("피팅 작업 생성에 실패했습니다.");
      setIsProcessing(false);
      setJobStatus(null);
    }
  };

  const totalPrice = Object.values(selectedClothes)
    .reduce((sum, item) => sum + (item?.price || 0), 0);

  const canRandom = Object.values(categoryIds).some(id => id !== 0);

  // Helper to render a Box
  const renderBox = (part: FittingPart, label: string) => {
    const item = selectedClothes[part];
    const isPinned = pinnedItems[part];
    const isExcluded = excludedParts[part];

    const handleClick = () => {
      if (item) {
        setItemOptionsTarget(part);
      } else {
        // If excluded, un-exclude first? No, let's keep it simple. Open modal directly.
        // Or if excluded, maybe we want to un-exclude immediately?
        // Let's just open selector. Selector will handle selection.
        if (isExcluded) {
          setExcludedParts(prev => ({ ...prev, [part]: false }));
        }
        setSelectorTarget(part);
      }
    };

    return (
      <button
        onClick={handleClick}
        className={`w-[84px] h-[84px] rounded-2xl shadow-[0_2px_12px_rgba(0,0,0,0.04)] border flex items-center justify-center relative flex-shrink-0 transition-all active:scale-95 ${isExcluded ? 'bg-gray-100 border-gray-200' : 'bg-white border-gray-50'
          }`}
      >
        {item ? (
          <>
            <img src={item.imageUrl} alt={label} className="w-full h-full object-cover rounded-2xl" />

            {/* Visual Indicator for Pinned */}
            {isPinned && (
              <div className="absolute top-1.5 right-1.5 w-5 h-5 bg-[#54738C] rounded-full flex items-center justify-center shadow-md border border-white z-10">
                <Pin size={10} className="text-white" fill="currentColor" />
              </div>
            )}
          </>
        ) : (
          isExcluded ? (
            <div className="flex flex-col items-center justify-center text-gray-400 gap-1">
              <Ban size={20} strokeWidth={2} />
            </div>
          ) : (
            <span className="text-xs text-gray-300 font-medium">{label}</span>
          )
        )}
      </button>
    );
  };

  return (
    <div className="min-h-screen bg-white max-w-md mx-auto pb-24">
      <Header title="RE:FIT" showLogo={true} />

      <div className="pt-[80px] px-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-[#1A1A1A] mb-1">가상 피팅</h1>
          <p className="text-sm text-gray-500">AI로 나에게 어울리는 코디를 확인하세요</p>
          <div className="h-px bg-gray-200 mt-4" />
        </div>

        {/* Layout: Boxes around Avatar */}
        <div className="flex justify-between items-center mb-8 relative">
          {/* Left Column */}
          <div className="flex flex-col gap-5 z-10">
            {renderBox('outer', '아우터')}
            {renderBox('top', '상의')}
            {renderBox('bottom', '바지')}
            {renderBox('onepiece', '원피스')}
          </div>

          {/* Avatar Center */}
          <div className="flex-1 flex justify-center mx-6 h-[380px] relative">
            <div
              className={`h-full aspect-[2/5.6] bg-[#F4F7F8] rounded-[24px] flex items-center justify-center overflow-hidden border border-gray-100 relative shadow-sm ${(fittingResultUrl || avatarUrl) && !isProcessing ? 'cursor-pointer hover:opacity-90 transition-opacity' : ''}`}
              onClick={() => !isProcessing && (fittingResultUrl || avatarUrl) && setShowImagePreview(true)}
            >
              {/* Loading Overlay - Avatar Area Only */}
              {isProcessing && jobStatus && <AvatarLoadingOverlay status={jobStatus} />}

              {fittingResultUrl ? (
                <img
                  src={fittingResultUrl}
                  className="w-full h-full object-cover object-top"
                  alt="Fitting Result"
                />
              ) : (
                avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt="Avatar"
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-1">
                    <div className="w-12 h-12 bg-gray-50 rounded-full flex items-center justify-center">
                      <span className="text-lg text-gray-300">?</span>
                    </div>
                    <span className="text-[10px] text-gray-400 font-medium">No Avatar</span>
                  </div>
                )
              )}
            </div>
          </div>

          {/* Right Column */}
          <div className="flex flex-col gap-5 z-10">
            {renderBox('bag', '가방')}
            {renderBox('shoes', '신발')}
            {renderBox('acc', '소품')}
          </div>
        </div>

        {/* Selected Items List - Collapsible Accordion */}
        <div className="bg-[#F8F9FA] rounded-2xl mb-6 overflow-hidden">
          {/* Header - Always visible, clickable */}
          <button
            onClick={() => setIsItemsExpanded(!isItemsExpanded)}
            className="w-full flex justify-between items-center p-5 hover:bg-gray-100/50 transition-colors"
          >
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-gray-900">선택된 아이템</h3>
              <span className="text-xs text-gray-500 bg-white px-2 py-0.5 rounded-full">
                {Object.values(selectedClothes).filter(i => i !== null).length}개
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-[#54738C] font-bold text-lg">{totalPrice.toLocaleString()}원</span>
              {isItemsExpanded ? (
                <ChevronUp className="w-5 h-5 text-gray-400" />
              ) : (
                <ChevronDown className="w-5 h-5 text-gray-400" />
              )}
            </div>
          </button>

          {/* Expandable Content */}
          {isItemsExpanded && (
            <div className="px-5 pb-5">
              <div className="flex flex-col gap-3">
                {Object.values(selectedClothes).filter(i => i !== null).length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-8 text-gray-400">
                    <Sparkles className="w-8 h-8 mb-2 opacity-50" />
                    <p className="text-sm">선택된 아이템이 없습니다</p>
                  </div>
                ) : (
                  Object.entries(selectedClothes).map(([key, item]) => {
                    if (!item) return null;
                    const isPinned = pinnedItems[key as FittingPart];
                    return (
                      <div key={key} className="flex items-center bg-white p-3 rounded-xl border border-gray-100 shadow-sm relative group">
                        {/* Pin Indicator in List */}
                        {isPinned && (
                          <div className="absolute top-2 right-2 text-[#54738C]">
                            <Pin size={14} fill="currentColor" />
                          </div>
                        )}

                        <div className="w-12 h-12 bg-gray-50 rounded-lg overflow-hidden flex-shrink-0 mr-3">
                          <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-[10px] text-gray-500 mb-0.5">{item.categoryName}</p>
                          <p className="text-xs font-medium text-gray-900 break-words line-clamp-2 pr-5">{item.name || '상품명 없음'}</p>
                        </div>
                        <div className="flex items-center gap-3 ml-2">
                          <span className="text-sm font-bold text-gray-900">{(item.price || 0).toLocaleString()}원</span>
                          <button
                            onClick={() => navigate(`/product/${item.id}`)}
                            className="text-gray-400 hover:text-gray-600"
                          >
                            <ExternalLink size={16} />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 mb-3">
          <button
            onClick={handleRandom}
            disabled={isProcessing || isRandomizing || !canRandom}
            className={`flex-1 py-3.5 rounded-full border border-[#54738C] text-[#54738C] font-bold flex items-center justify-center gap-2 transition-colors ${!isProcessing && !isRandomizing && canRandom ? 'hover:bg-[#54738C]/5' : 'opacity-50 cursor-not-allowed'}`}
          >
            {isRandomizing ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
            {isRandomizing ? "조합중..." : "랜덤조합"}
          </button>
          <button
            onClick={async () => {
              try {
                const history = await getFittingHistoryApi();
                setHistoryItems(history);
                setShowHistoryModal(true);
              } catch (e) {
                console.error("Failed to load history", e);
                setToastMessage("이력을 불러오는데 실패했습니다.");
              }
            }}
            className="flex-1 py-3.5 rounded-full border border-gray-300 text-gray-600 font-bold flex items-center justify-center gap-2 hover:bg-gray-50 transition-colors"
          >
            <History size={18} />
            이력보기
          </button>
          <button
            onClick={handleReset}
            disabled={isProcessing}
            className={`py-3.5 px-4 rounded-full border border-gray-300 text-gray-600 font-bold flex items-center justify-center transition-colors ${!isProcessing ? 'hover:bg-gray-50' : 'opacity-50 cursor-not-allowed'}`}
          >
            <RotateCcw size={18} />
          </button>
        </div>

        <button
          onClick={handleSimulate}
          disabled={isProcessing}
          className="w-full bg-[#54738C] text-white py-4 rounded-full text-lg font-bold shadow-lg hover:bg-[#435c70] transition-all disabled:opacity-70 disabled:cursor-not-allowed"
        >
          {isProcessing ? "AI가 피팅 중입니다..." : "가상 피팅 시작하기"}
        </button>

      </div>
      <BottomNav currentPage="virtualFitting" />

      {/* History Modal */}
      <HistoryModal
        isOpen={showHistoryModal}
        onClose={() => setShowHistoryModal(false)}
        historyItems={historyItems}
        onSelectItem={async (job) => {
          // Set the result image
          if (job.resultImageUrl) {
            setFittingResultUrl(job.resultImageUrl);
          }
          // Populate selected clothes from history using getClothesDetailApi (same as URL params flow)
          if (job.clothes && job.clothes.length > 0) {
            const newSelected: Record<FittingPart, FittingProduct | null> = {
              outer: null, top: null, bottom: null, onepiece: null, shoes: null, bag: null, acc: null
            };
            await Promise.all(job.clothes.map(async (c) => {
              try {
                const detail = await getClothesDetailApi(c.clothesId);
                if (detail) {
                  // Use majorCategory from detail response to determine part
                  const part = mapCategoryToPart(detail.majorCategory);
                  if (part) {
                    newSelected[part] = {
                      id: c.clothesId,
                      name: detail.productName,
                      imageUrl: detail.thumbnail || detail.images?.[0]?.imageUrl || '',
                      price: detail.price ?? 0,
                      categoryName: getCategoryName(part)
                    };
                  }
                }
              } catch (e) {
                console.error(`Failed to load detail for clothesId: ${c.clothesId}`, e);
              }
            }));
            setSelectedClothes(newSelected);
          }
        }}
      />

      {/* Fullscreen Image Preview Modal */}
      {showImagePreview && (fittingResultUrl || avatarUrl) && (
        <div
          className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center p-4"
          onClick={() => setShowImagePreview(false)}
        >
          <button
            className="absolute bottom-8 left-1/2 -translate-x-1/2 w-12 h-12 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center text-white transition-colors"
            onClick={() => setShowImagePreview(false)}
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={fittingResultUrl || avatarUrl || ''}
            alt={fittingResultUrl ? "Fitting Result" : "Avatar"}
            className="max-w-full max-h-full object-contain rounded-lg"
            onClick={(e) => e.stopPropagation()}
          />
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

      {/* Product Detail Modal / Overlay */}
      {viewingProductId && (
        <div className="fixed inset-0 z-[100] bg-white overflow-y-auto">
            <ClothesDetail 
                clothesId={viewingProductId} 
                onClose={() => setViewingProductId(null)} 
            />
        </div>
      )}
      {/* Clothing Selector Modal */}
      <ClothingSelectModal
        isOpen={!!selectorTarget}
        onClose={() => setSelectorTarget(null)}
        initialPart={selectorTarget || 'top'}
        categoryIds={categoryIds}
        userId={Number(userId)}
        allCategories={allCategories}
        onDetail={(id) => setViewingProductId(id)}
        onExclude={async () => {
          if (selectorTarget) {
            // Force exclude on
            setExcludedParts(prev => ({ ...prev, [selectorTarget]: true }));
            // Also ensure it is cleared
            setSelectedClothes(prev => ({ ...prev, [selectorTarget]: null }));
            setSelectorTarget(null);
          }
        }}
        onSelect={async (part, product) => {
          setSelectorTarget(null); // Close modal

          // 1. Set what we have immediately (optimistic UI)
          setSelectedClothes(prev => ({ ...prev, [part]: product }));

          // 2. Fetch fresh details to ensure price/name are correct
          try {
            const detail = await getClothesDetailApi(product.id);
            if (detail) {
              setSelectedClothes(prev => ({
                ...prev,
                [part]: {
                  ...product,
                  name: detail.productName,
                  price: detail.price ?? detail.purchasePrice ?? 0,
                  imageUrl: detail.thumbnail || detail.images?.[0]?.imageUrl || product.imageUrl
                }
              }));
            }
          } catch (e) {
            console.error("Failed to fetch fresh details on select", e);
          }

          // If the item was excluded, un-exclude it automatically
          if (excludedParts[part]) {
            setExcludedParts(prev => ({ ...prev, [part]: false }));
          }
        }}
      />

      {/* Item Options Modal for filled slots */}
      <ItemOptionsModal
        isOpen={!!itemOptionsTarget}
        onClose={() => setItemOptionsTarget(null)}
        item={itemOptionsTarget ? selectedClothes[itemOptionsTarget] : null}
        partName={itemOptionsTarget ? getCategoryName(itemOptionsTarget) : ''}
        isPinned={itemOptionsTarget ? pinnedItems[itemOptionsTarget] : false}
        onAction={(action) => {
          if (!itemOptionsTarget) return;
          const part = itemOptionsTarget;

          if (action === 'CHANGE') {
            // Open selector for the same part
            setSelectorTarget(part);
          } else if (action === 'PIN') {
            togglePin(part);
          } else if (action === 'REMOVE') {
            handleRemoveItem(part);
          }
        }}
      />
    </div>
  );
}