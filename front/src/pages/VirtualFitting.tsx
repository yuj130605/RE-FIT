import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { useSelector } from "react-redux";
import { X, RotateCcw, Sparkles, ExternalLink } from "lucide-react";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import FloatingChatButton from "@/components/FloatingChatButton";
import { getClothesDetailApi, searchPublicClothesApi } from "@/api/clothes";
import { simulateFittingApi } from "@/api/fitting";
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

      <div className="h-12 flex items-center justify-center">
        <p key={msgIndex} className="text-xl font-bold text-gray-800 animate-slide-up-fade">
          {messages[msgIndex]}
        </p>
      </div>

      <style>{`
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        .animate-fade-in { animation: fadeIn 0.3s ease-out; }
        
        @keyframes slideUpFade {
          0% { opacity: 0; transform: translateY(10px); }
          20% { opacity: 1; transform: translateY(0); }
          80% { opacity: 1; transform: translateY(0); }
          100% { opacity: 0; transform: translateY(-10px); }
        }
        .animate-slide-up-fade {
          animation: slideUpFade 2.5s ease-in-out infinite;
        }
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
  const [isSimulating, setIsSimulating] = useState(false);
  const [fittingResultUrl, setFittingResultUrl] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState("");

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

  const handleRemoveItem = (part: FittingPart) => {
    setSelectedClothes(prev => ({ ...prev, [part]: null }));
  };

  const handleReset = () => {
    setSelectedClothes({
      outer: null, top: null, bottom: null, onepiece: null, shoes: null, bag: null, acc: null
    });
    setFittingResultUrl(null);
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
          // 1) Get total pages with minimal payload
          const metaRes = await searchPublicClothesApi({ majorCategory: majorId, page: 0, limit: 1 });
          const totalPages = metaRes.totalPages ?? 0;
          if (totalPages <= 0) return;

          // 2) Try a few random pages to avoid empty results
          let picked = false;
          for (let attempt = 0; attempt < 3; attempt += 1) {
            const randomPage = Math.floor(Math.random() * totalPages);
            const res = await searchPublicClothesApi({ majorCategory: majorId, page: randomPage, limit: 50 });
            if (res.items && res.items.length > 0) {
              const randomItem = res.items[Math.floor(Math.random() * res.items.length)];
              newSelected[key] = {
                id: randomItem.clothesId,
                name: randomItem.productName || '상품명 없음',
                imageUrl: randomItem.imageUrl,
                price: randomItem.price,
                categoryName: getLabel(key)
              };
              picked = true;
              break;
            }
          }

          if (!picked) {
            // fallback to first page if random pages were empty
            const res = await searchPublicClothesApi({ majorCategory: majorId, page: 0, limit: 50 });
            if (res.items && res.items.length > 0) {
              const randomItem = res.items[Math.floor(Math.random() * res.items.length)];
              try {
                const detail = await getClothesDetailApi(randomItem.clothesId);
                newSelected[key] = {
                  id: randomItem.clothesId,
                  name: detail.productName || randomItem.productName || '상품명 없음',
                  imageUrl: detail.thumbnail || randomItem.imageUrl,
                  price: detail.price ?? randomItem.price,
                  categoryName: getLabel(key)
                };
              } catch (e) {
                console.error(`Detail fetch failed for ${randomItem.clothesId}`, e);
                newSelected[key] = {
                  id: randomItem.clothesId,
                  name: randomItem.productName || '상품명 없음',
                  imageUrl: randomItem.imageUrl,
                  price: randomItem.price,
                  categoryName: getLabel(key)
                };
              }
            }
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
                      <p className="text-xs font-medium text-gray-900 break-words line-clamp-2">{item.name || '상품명 없음'}</p>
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
            className="flex-1 py-3.5 rounded-xl border border-[#54738C] text-[#54738C] font-bold flex items-center justify-center gap-2 hover:bg-[#54738C]/5 transition-colors"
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