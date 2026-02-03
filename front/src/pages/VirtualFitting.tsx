import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { useSelector } from "react-redux";
import { X, RotateCcw, Sparkles, ExternalLink, History, ChevronDown, ChevronUp } from "lucide-react";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import FloatingChatButton from "@/components/FloatingChatButton";
import { getClothesDetailApi, searchPublicClothesApi } from "@/api/clothes";
import { createFittingJobApi, getFittingJobStatusApi, getFittingHistoryApi } from "@/api/fitting";
import { getUserProfileApi } from "@/api/user";
import type { RootState } from "@/store";
import type { FittingJobStatus, FittingJobResponse } from "@/types/fitting";

type FittingPart = 'outer' | 'top' | 'bottom' | 'onepiece' | 'shoes' | 'bag' | 'acc';

interface FittingProduct {
  id: number;
  name?: string;
  imageUrl: string;
  price?: number;
  categoryName?: string;
}

// Avatar Loading Overlay (non-blocking)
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

  if (!isOpen) return null;

  const completedItems = historyItems.filter(item => item.status === "COMPLETED" && item.resultImageUrl);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
      <div
        className={`relative w-full max-w-md bg-white rounded-t-3xl shadow-2xl transition-all duration-300 ${isExpanded ? "h-[80vh]" : "h-[50vh]"
          }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Handle */}
        <div className="flex justify-center pt-3 pb-2">
          <div className="w-10 h-1 bg-gray-300 rounded-full" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 pb-3 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-900">피팅 이력</h2>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            >
              {isExpanded ? <ChevronDown size={20} /> : <ChevronUp size={20} />}
            </button>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            >
              <X size={20} />
            </button>
          </div>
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
                    className="w-full h-full object-cover"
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

// Polling Configuration
const POLLING_INTERVAL = 3000; // 3초마다 상태 확인
const MAX_POLLING_ATTEMPTS = 60; // 최대 3분 (3초 * 60)

// Helper function to map backend category to FittingPart
// Handles both major categories and subcategories from the database
const mapCategoryToPart = (category: string | null): FittingPart | null => {
  if (!category) return null;
  const c = category.toLowerCase();

  // 아우터 (Major: 6) - jackets, coats, paddings
  if (c.includes('아우터') || c.includes('outer') || c.includes('자켓') || c.includes('코트') ||
    c.includes('패딩') || c.includes('점퍼') || c.includes('재킷') || c.includes('무스탕') ||
    c.includes('베스트') || c.includes('블루종') || c.includes('카디건') || c.includes('플리스') ||
    c.includes('집업') || c.includes('뽀글이') || c.includes('라이더스')) return 'outer';

  // 상의 (Major: 3) - tops, shirts, t-shirts
  if (c.includes('상의') || c.includes('top') || c.includes('티셔츠') || c.includes('셔츠') ||
    c.includes('니트') || c.includes('스웨터') || c.includes('맨투맨') || c.includes('블라우스') ||
    c.includes('후드') || c.includes('피케') || c.includes('카라') || c.includes('브라탑') ||
    c.includes('유니폼') || c.includes('반소매') || c.includes('긴소매') || c.includes('민소매') ||
    c.includes('나시')) return 'top';

  // 바지 (Major: 2) - pants, bottoms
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

  // 소품 (Major: 4) - accessories
  if (c.includes('소품') || c.includes('acc') || c.includes('악세서리') || c.includes('액세') ||
    c.includes('모자') || c.includes('양말') || c.includes('머플러') || c.includes('벨트') ||
    c.includes('선글라스') || c.includes('안경') || c.includes('시계') || c.includes('주얼리') ||
    c.includes('레그웨어')) return 'acc';

  // Fallback: check for major category ID patterns if nothing matched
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
  const [isProcessing, setIsProcessing] = useState(false);
  const [jobStatus, setJobStatus] = useState<FittingJobStatus | null>(null);
  const [fittingResultUrl, setFittingResultUrl] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState("");
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [historyItems, setHistoryItems] = useState<FittingJobResponse[]>([]);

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

  // Load Pinned Items from URL Params
  useEffect(() => {
    const loadFromParams = async () => {
      const ids: Partial<Record<FittingPart, string | null>> = {
        outer: searchParams.get('outerId'),
        top: searchParams.get('topId'),
        bottom: searchParams.get('bottomId'),
        onepiece: searchParams.get('onepieceId'),
        shoes: searchParams.get('shoesId'),
        bag: searchParams.get('bagId'),
        acc: searchParams.get('accId'),
      };

      const newSelected = { ...selectedClothes };
      let hasChanges = false;

      const promises = (Object.keys(ids) as FittingPart[]).map(async (key) => {
        const id = ids[key];
        if (id && (!selectedClothes[key] || String(selectedClothes[key]?.id) !== id)) {
          try {
            const detail = await getClothesDetailApi(Number(id));
            if (detail) {
              newSelected[key] = {
                id: Number(id),
                name: detail.productName,
                imageUrl: detail.thumbnail || (detail.images && detail.images[0]) || '',
                price: detail.price,
                categoryName: key === 'outer' ? '아우터' :
                  key === 'top' ? '상의' :
                    key === 'bottom' ? '바지' :
                      key === 'onepiece' ? '원피스/스커트' :
                        key === 'shoes' ? '신발' :
                          key === 'bag' ? '가방' : '소품'
              };
              hasChanges = true;
            }
          } catch (e) {
            console.error(`Failed to load detail for ${key}: ${id}`, e);
          }
        }
      });

      await Promise.all(promises);
      if (hasChanges) setSelectedClothes(newSelected);
    };

    loadFromParams();
  }, [searchParams]);

  // Fetch User Avatar
  useEffect(() => {
    if (userId) {
      getUserProfileApi(userId)
        .then(res => {
          if (res.avatarUrl) setAvatarUrl(res.avatarUrl);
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
        // 완료: 결과 표시
        if (pollingIntervalRef.current) {
          clearInterval(pollingIntervalRef.current);
          pollingIntervalRef.current = null;
        }
        setFittingResultUrl(response.resultImageUrl);
        setIsProcessing(false);
        setJobStatus(null);
        pollingAttemptsRef.current = 0;
      } else if (response.status === "FAILED") {
        // 실패: 에러 표시
        if (pollingIntervalRef.current) {
          clearInterval(pollingIntervalRef.current);
          pollingIntervalRef.current = null;
        }
        setToastMessage(response.errorMessage || "피팅에 실패했습니다.");
        setIsProcessing(false);
        setJobStatus(null);
        pollingAttemptsRef.current = 0;
      } else {
        // PENDING 또는 PROCESSING: 폴링 계속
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
      // 에러가 발생해도 계속 폴링 (네트워크 일시적 문제 가능성)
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

  const handleRemoveItem = (part: FittingPart) => {
    setSelectedClothes(prev => ({ ...prev, [part]: null }));
  };

  const handleReset = () => {
    // 진행 중인 폴링 중지
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
    }
    setSelectedClothes({
      outer: null, top: null, bottom: null, onepiece: null, shoes: null, bag: null, acc: null
    });
    setFittingResultUrl(null);
    setIsProcessing(false);
    setJobStatus(null);
    pollingAttemptsRef.current = 0;
    navigate('/virtual-fitting'); // Clear params
  };

  const handleRandom = async () => {
    // Basic Category Name Helper
    const getLabel = (p: FittingPart) => {
      if (p === 'outer') return '아우터';
      if (p === 'top') return '상의';
      if (p === 'bottom') return '바지';
      if (p === 'onepiece') return '원피스/스커트';
      if (p === 'shoes') return '신발';
      if (p === 'bag') return '가방';
      return '소품';
    };

    try {
      const parts: { key: FittingPart; majorId: number }[] = [
        { key: 'outer', majorId: 6 },
        { key: 'top', majorId: 3 },
        { key: 'bottom', majorId: 2 },
        { key: 'onepiece', majorId: 7 },
        { key: 'shoes', majorId: 5 },
        { key: 'bag', majorId: 1 },
        { key: 'acc', majorId: 4 },
      ];

      const newSelected = { ...selectedClothes };

      await Promise.all(parts.map(async ({ key, majorId }) => {
        try {
          // Fetch 50 items to pick from
          const res = await searchPublicClothesApi({ majorCategory: majorId, page: 1, limit: 50 });
          if (res.items && res.items.length > 0) {
            const randomItem = res.items[Math.floor(Math.random() * res.items.length)];
            newSelected[key] = {
              id: randomItem.clothesId,
              name: randomItem.productName || '상품명 없음',
              imageUrl: randomItem.imageUrl,
              price: randomItem.price,
              categoryName: getLabel(key)
            };
          }
        } catch (e) {
          console.error(`Random fetch failed for ${key}`, e);
        }
      }));

      setSelectedClothes(newSelected);
    } catch (e) {
      console.error("Random generation failed", e);
      setToastMessage("랜덤 추천에 실패했습니다.");
    }
  };

  const handleSimulate = async () => {
    // Only simulate if at least one item is selected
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
      // 1. 피팅 작업 생성
      const jobResponse = await createFittingJobApi({ clothesIds });
      const jobId = jobResponse.jobId;

      // 2. 폴링 시작
      pollJobStatus(jobId); // 즉시 한 번 호출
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

  // Helper to render a Box
  const renderBox = (part: FittingPart, label: string) => {
    const item = selectedClothes[part];
    return (
      <div className="w-[84px] h-[84px] bg-white rounded-2xl shadow-[0_2px_12px_rgba(0,0,0,0.04)] border border-gray-50 flex items-center justify-center relative flex-shrink-0 transition-transform hover:scale-105">
        {item ? (
          <>
            <img src={item.imageUrl} alt={label} className="w-full h-full object-cover rounded-2xl" />
            <button
              onClick={() => handleRemoveItem(part)}
              className="absolute -top-1.5 -right-1.5 w-6 h-6 bg-gray-900 rounded-full flex items-center justify-center text-white shadow-md z-10 border border-white"
            >
              <X size={12} />
            </button>
          </>
        ) : (
          <span className="text-xs text-gray-300 font-medium">{label}</span>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-white max-w-md mx-auto pb-24">
      <Header title="RE:FIT" showLogo={true} />

      <div className="pt-[60px] px-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-[#1A1A1A] mb-1">가상 피팅</h1>
          <p className="text-sm text-gray-500">AI로 나에게 어울리는 코디를 확인하세요</p>
          <div className="h-px bg-gray-200 mt-4" />
        </div>

        {/* Layout: Boxes around Avatar */}
        {/* We use a Grid/Flex layout. Left Column, Avatar, Right Column */}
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
            <div className="h-full aspect-[2/5.6] bg-[#F4F7F8] rounded-[24px] flex items-center justify-center overflow-hidden border border-gray-100 relative shadow-sm">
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

        {/* Selected Items List */}
        <div className="bg-[#F8F9FA] rounded-2xl p-5 mb-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold text-gray-900">선택된 아이템</h3>
            <span className="text-[#54738C] font-bold text-lg">{totalPrice.toLocaleString()}원</span>
          </div>

          <div className="flex flex-col gap-3">
            {Object.values(selectedClothes).filter(i => i !== null).length === 0 ? (
              <div className="text-center py-4 text-gray-400 text-xs">
                선택된 아이템이 없습니다.
              </div>
            ) : (
              Object.entries(selectedClothes).map(([key, item]) => {
                if (!item) return null;
                return (
                  <div key={key} className="flex items-center bg-white p-3 rounded-xl border border-gray-100 shadow-sm">
                    <div className="w-12 h-12 bg-gray-50 rounded-lg overflow-hidden flex-shrink-0 mr-3">
                      <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] text-gray-500 mb-0.5">{item.categoryName}</p>
                      <p className="text-xs font-medium text-gray-900 truncate">{item.name || '상품명 없음'}</p>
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

        {/* Action Buttons */}
        <div className="flex gap-3 mb-3">
          <button
            onClick={handleRandom}
            disabled={isProcessing}
            className="flex-1 py-3.5 rounded-xl border border-[#54738C] text-[#54738C] font-bold flex items-center justify-center gap-2 hover:bg-[#54738C]/5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Sparkles size={18} />
            랜덤조합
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
            className="flex-1 py-3.5 rounded-xl border border-gray-300 text-gray-600 font-bold flex items-center justify-center gap-2 hover:bg-gray-50 transition-colors"
          >
            <History size={18} />
            이력보기
          </button>
          <button
            onClick={handleReset}
            className="py-3.5 px-4 rounded-xl border border-gray-300 text-gray-600 font-bold flex items-center justify-center hover:bg-gray-50 transition-colors"
          >
            <RotateCcw size={18} />
          </button>
        </div>

        <button
          onClick={handleSimulate}
          disabled={isProcessing}
          className="w-full bg-[#54738C] text-white py-4 rounded-xl text-lg font-bold shadow-lg hover:bg-[#435c70] transition-all disabled:opacity-70 disabled:cursor-not-allowed"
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
        onSelectItem={(job) => {
          // Set the result image
          if (job.resultImageUrl) {
            setFittingResultUrl(job.resultImageUrl);
          }
          // Populate selected clothes from history
          if (job.clothes && job.clothes.length > 0) {
            const newSelected: Record<FittingPart, FittingProduct | null> = {
              outer: null, top: null, bottom: null, onepiece: null, shoes: null, bag: null, acc: null
            };
            for (const c of job.clothes) {
              const part = mapCategoryToPart(c.category);
              if (part) {
                newSelected[part] = {
                  id: c.clothesId,
                  name: c.productName || undefined,
                  imageUrl: c.imageUrl,
                  categoryName: c.category || undefined,
                };
              }
            }
            setSelectedClothes(newSelected);
          }
        }}
      />

      {/* Toast Notification */}
      {
        toastMessage && (
          <div className="fixed bottom-24 left-1/2 transform -translate-x-1/2 px-6 py-3 bg-gray-800/90 text-white rounded-full text-sm font-medium shadow-lg z-50 animate-fade-in-up transition-opacity duration-300">
            {toastMessage}
          </div>
        )
      }
    </div>
  );
}