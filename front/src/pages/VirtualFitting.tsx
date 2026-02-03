import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { useSelector } from "react-redux";
import { X, RotateCcw, Sparkles, ExternalLink, Pin, PinOff, Ban } from "lucide-react";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import FloatingChatButton from "@/components/FloatingChatButton";
import { getClothesDetailApi, searchPublicClothesApi } from "@/api/clothes";
import { simulateFittingApi } from "@/api/fitting";
import { getCategoriesApi } from "@/api/metadata";
import { getUserProfileApi } from "@/api/user";
import type { RootState } from "@/store";

type FittingPart = 'outer' | 'top' | 'bottom' | 'onepiece' | 'shoes' | 'bag' | 'acc';

interface FittingProduct {
  id: number;
  name?: string;
  imageUrl: string;
  price?: number;
  categoryName?: string;
}

// Loading Overlay Component
const LoadingOverlay = () => {
  const messages = [
    "AI가 옷을 입히고 있습니다",
    "열심히 갈아입는 중",
    "옷을 잘못 입는 경우도 있어요",
    "그런 경우엔 한 번 더 가상피팅을 진행해주세요"
  ];
  const [msgIndex, setMsgIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setMsgIndex((prev) => (prev + 1) % messages.length);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="fixed inset-0 bg-white/95 z-50 flex flex-col items-center justify-center animate-fade-in text-center px-6">
      <div className="w-16 h-16 border-4 border-[#54738C]/30 border-t-[#54738C] rounded-full animate-spin mb-8" />
      <div className="h-12 flex items-center justify-center overflow-hidden">
        <p key={msgIndex} className="text-xl font-bold text-gray-800 animate-fade-in-up">
          {messages[msgIndex]}
        </p>
      </div>
      <style>{`
        @keyframes fadeInUp { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        .animate-fade-in-up { animation: fadeInUp 0.5s ease-out; }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        .animate-fade-in { animation: fadeIn 0.3s ease-out; }
      `}</style>
    </div>
  );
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
  const [isSimulating, setIsSimulating] = useState(false);
  const [fittingResultUrl, setFittingResultUrl] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState("");
  const [isInitialized, setIsInitialized] = useState(false);
  
  // Dynamic Category IDs
  const [categoryIds, setCategoryIds] = useState<Record<FittingPart, number>>({
    outer: 0, top: 0, bottom: 0, onepiece: 0, shoes: 0, bag: 0, acc: 0
  });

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

  // Load Initial State (Params > SessionStorage > Default)
  useEffect(() => {
    const loadState = async () => {
      // 1. Check URL Params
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
                  imageUrl: detail.thumbnail || (detail.images && detail.images[0]) || '',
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
            if (parsed.selectedClothes) setSelectedClothes(parsed.selectedClothes);
            else setSelectedClothes({ outer: null, top: null, bottom: null, onepiece: null, shoes: null, bag: null, acc: null }); // Reset if invalid
            
            if (parsed.pinnedItems) setPinnedItems(parsed.pinnedItems);
            else setPinnedItems({ outer: false, top: false, bottom: false, onepiece: false, shoes: false, bag: false, acc: false });

            if (parsed.excludedParts) setExcludedParts(parsed.excludedParts);
            else setExcludedParts({ outer: false, top: false, bottom: false, onepiece: false, shoes: false, bag: false, acc: false });

            if (parsed.fittingResultUrl) setFittingResultUrl(parsed.fittingResultUrl);
            else setFittingResultUrl(null);
          } catch (e) {
            console.error("Failed to parse saved state", e);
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
      excludedParts,
      fittingResultUrl 
    };
    sessionStorage.setItem(storageKey, JSON.stringify(state));
  }, [selectedClothes, pinnedItems, excludedParts, fittingResultUrl, isInitialized, userId]);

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

  const handleRemoveItem = (part: FittingPart) => {
    if (pinnedItems[part]) {
      setToastMessage("핀 고정된 아이템은 삭제할 수 없습니다.");
      return;
    }
    setSelectedClothes(prev => ({ ...prev, [part]: null }));
  };

  const togglePin = (part: FittingPart) => {
    if (!selectedClothes[part]) return; // Cannot pin empty
    setPinnedItems(prev => ({ ...prev, [part]: !prev[part] }));
  };

  const toggleExclude = (part: FittingPart) => {
    // If item exists, remove it first? Or just toggle exclude?
    // User said: "If category is empty, press once -> X".
    // If item exists, we probably shouldn't be here (renderBox handles it) or we treat it as remove+exclude?
    // Let's assume this is called on the empty slot.
    setExcludedParts(prev => ({ ...prev, [part]: !prev[part] }));
  };

  const handleReset = () => {
    // Only reset unpinned items? Or everything? usually 'Reset' implies everything.
    // However, if user uses pins, maybe they want to keep pinned items.
    // Let's ask: "Everything reset" usually forces user to unpin if they want to clear.
    // But safely, let's reset everything including pins for a true "Reset".
    // Wait, better UX: Reset clears only UNPINNED items? 
    // "Reset" button usually means "Start over". 
    // Let's clear everything for now to be simple, matching "Initial state".
    
    // User might want to keep pinned items even on reset. 
    // Let's clear ONLY unpinned items. This is a common pattern in "Random/Reset" with locks.
    
    // Actually, "Reset" usually means "Clear All". 
    // If I click Reset, I expect all gone.
    
    setSelectedClothes(prev => {
      const next = { ...prev };
      (Object.keys(prev) as FittingPart[]).forEach(key => {
        if (!pinnedItems[key]) {
          next[key] = null;
        }
      });
      return next;
    });
    // If we only cleared unpinned, we keep fittingResultUrl? No, result invalid if items changed.
    setFittingResultUrl(null);
    navigate('/virtual-fitting'); // Clear params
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
         return; // Categories not loaded yet or failed
      }

      const newSelected = { ...selectedClothes };
      let hasUpdates = false;

      await Promise.all(parts.map(async ({ key, majorId }) => {
        // Skip if pinned or excluded
        if (pinnedItems[key]) return;
        if (excludedParts[key]) return;

        try {
          // 1) Get total pages
          const metaRes = await searchPublicClothesApi({ majorCategory: majorId, page: 0, limit: 1 });
          const totalPages = metaRes.totalPages ?? 0;

          // If totalPages is not available or zero, try fetching the first page with multiple items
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
                     detailImage = detail.thumbnail || (detail.images && detail.images[0]) || detailImage;
                   } catch (e) {
                      // ignore detail fetch fail
                   }
                }

                newSelected[key] = {
                  id: Number(norm.id) || randomItem.clothesId || null,
                  name: detailName || '상품명 없음',
                  imageUrl: detailImage || '',
                  price: detailPrice || 0,
                  categoryName: getCategoryName(key)
                };
              hasUpdates = true;
            }
            return;
          }

          // 2) Try random pages (if totalPages present)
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
                     detailImage = detail.thumbnail || (detail.images && detail.images[0]) || detailImage;
                   } catch (e) {
                      // ignore detail fetch fail
                   }
                }

                newSelected[key] = {
                  id: Number(norm.id) || randomItem.clothesId || null,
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
            // fallback to first page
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
                     detailImage = detail.thumbnail || (detail.images && detail.images[0]) || detailImage;
                   } catch (e) {
                      // ignore detail fetch fail
                   }
                }

                newSelected[key] = {
                  id: Number(norm.id) || randomItem.clothesId || null,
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

    setIsSimulating(true);
    try {
      const res = await simulateFittingApi({ clothesIds });
      if (res.resultImageUrl) {
        setFittingResultUrl(res.resultImageUrl);
      } else {
        setToastMessage("피팅 결과 이미지가 반환되지 않았습니다.");
      }
    } catch (e) {
      console.error("Simulation failed", e);
      setToastMessage("피팅 시뮬레이션에 실패했습니다.");
    } finally {
      setIsSimulating(false);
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

    // Interaction for empty box: Toggle Exclude
    const handleEmptyClick = () => {
      toggleExclude(part);
    };

    return (
      <div 
        className={`w-[84px] h-[84px] rounded-2xl shadow-[0_2px_12px_rgba(0,0,0,0.04)] border flex items-center justify-center relative flex-shrink-0 transition-all ${
          !item ? 'cursor-pointer hover:bg-gray-50' : ''
        } ${isExcluded ? 'bg-gray-100 border-gray-200' : 'bg-white border-gray-50'}`}
        onClick={!item ? handleEmptyClick : undefined}
      >
        {item ? (
          <>
            <img src={item.imageUrl} alt={label} className="w-full h-full object-cover rounded-2xl" />
            
            {/* Remove Button (Top Right) - Hidden if Pinned */}
            {!isPinned && (
              <button
                onClick={(e) => { e.stopPropagation(); handleRemoveItem(part); }}
                className="absolute -top-2.5 -right-2.5 w-7 h-7 bg-[#FF5E5E] rounded-full flex items-center justify-center text-white shadow-md z-10 border border-white"
              >
                <X size={14} strokeWidth={2.5} />
              </button>
            )}

            {/* Pin Button (Bottom Left) - Constant Visibility, Distinct */}
            <button
              onClick={(e) => { e.stopPropagation(); togglePin(part); }}
              className={`absolute -bottom-2.5 -left-2.5 w-7 h-7 rounded-full flex items-center justify-center shadow-md z-10 border border-white transition-colors ${
                isPinned ? 'bg-[#54738C] text-white' : 'bg-white text-gray-400'
              }`}
            >
              <Pin size={14} fill={isPinned ? "currentColor" : "none"} strokeWidth={2} />
            </button>
          </>
        ) : (
          isExcluded ? (
            <div className="absolute inset-0 flex items-center justify-center">
               <X size={48} className="text-gray-300" strokeWidth={1.5} />
            </div>
          ) : (
            <span className="text-xs text-gray-300 font-medium">{label}</span>
          )
        )}
      </div>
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
            <div className="h-full aspect-[2/5.6] bg-[#F4F7F8] rounded-[24px] flex items-center justify-center overflow-hidden border border-gray-100 relative shadow-sm">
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

        {/* Action Buttons */}
        <div className="flex gap-3 mb-3">
          <button
            onClick={handleRandom}
            disabled={!canRandom}
            className={`flex-1 py-3.5 rounded-xl border border-[#54738C] text-[#54738C] font-bold flex items-center justify-center gap-2 transition-colors ${canRandom ? 'hover:bg-[#54738C]/5' : 'opacity-50 cursor-not-allowed'}`}
          >
            <Sparkles size={18} />
            랜덤조합
          </button>
          <button
            onClick={handleReset}
            className="flex-1 py-3.5 rounded-xl border border-gray-300 text-gray-600 font-bold flex items-center justify-center gap-2 hover:bg-gray-50 transition-colors"
          >
            <RotateCcw size={18} />
            초기화
          </button>
        </div>

        <button
          onClick={handleSimulate}
          disabled={isSimulating}
          className="w-full bg-[#54738C] text-white py-4 rounded-xl text-lg font-bold shadow-lg hover:bg-[#435c70] transition-all disabled:opacity-70 disabled:cursor-not-allowed"
        >
          {isSimulating ? "AI가 피팅 중입니다..." : "가상 피팅 시작하기"}
        </button>

      </div>
      <BottomNav currentPage="virtualFitting" />

      {/* Loading Overlay */}
      {isSimulating && <LoadingOverlay />}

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