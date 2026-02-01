import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { useSelector } from 'react-redux';
import { X, MessageCircle } from 'lucide-react';
import Header from '@/components/Header';
import BottomNav from '@/components/BottomNav';
import { searchPublicClothesApi, getMyClothesApi } from '@/api/clothes';
import { getWishlistApi } from '@/api/wishlist';
import type { RootState } from '@/store';

// Mock avatar image
const AVATAR_IMAGE = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&h=600&fit=crop';

interface FittedItem {
  position: 'top' | 'bottom' | 'outer' | 'shoes' | 'accessories';
  productId: string;
  imageUrl: string;
}

export default function Fitting() {
  const navigate = useNavigate();
  const { userId } = useSelector((state: RootState) => state.auth);
  const [showSelectionModal, setShowSelectionModal] = useState(false);
  const [currentPosition, setCurrentPosition] = useState<'top' | 'bottom' | 'outer' | 'shoes' | 'accessories' | null>(null);
  const [selectedTab, setSelectedTab] = useState<'all' | 'wishlist' | 'closet'>('all');
  const [fittedItems, setFittedItems] = useState<FittedItem[]>([]);
  const [products, setProducts] = useState<any[]>([]);

  // fetch products for current tab
  useEffect(() => {
    let mounted = true;
    const fetchProducts = async () => {
      try {
        if (selectedTab === 'all') {
          const res = await searchPublicClothesApi({ page: 1, limit: 100 });
          if (!mounted) return;
          setProducts(res.items.map((it: any) => ({ ...it, id: String(it.clothesId), thumnail: it.imageUrl })));
        } else if (selectedTab === 'closet') {
          if (!userId) return;
          const res = await getMyClothesApi(userId, { page: 1, size: 100 });
          if (!mounted) return;
          setProducts(res.items.map((it: any) => ({ ...it, id: String(it.clothesId), thumnail: it.imageUrl })));
        } else if (selectedTab === 'wishlist') {
          const res = await getWishlistApi({ page: 1, size: 100 });
          if (!mounted) return;
          setProducts(res.items.map((it: any) => ({ ...it, id: String(it.clothesId), thumnail: it.imageUrl })));
        }
      } catch (err) {
        console.error('Failed to load products', err);
        if (mounted) setProducts([]);
      }
    };

    fetchProducts();
    return () => { mounted = false; };
  }, [selectedTab]);

  // 아이템 카테고리별로 매핑
  const categoryToPosition = (category: string): 'top' | 'bottom' | 'outer' | 'shoes' | 'accessories' => {
    if (category === '아우터') return 'outer';
    if (category === '상의') return 'top';
    if (category === '하의') return 'bottom';
    if (category === '신발') return 'shoes';
    return 'accessories';
  };

  // 피팅 버튼 클릭
  const handleFittingClick = (position: 'top' | 'bottom' | 'outer' | 'shoes' | 'accessories') => {
    setCurrentPosition(position);
    setShowSelectionModal(true);
  };

  // 아이템 선택
  const handleSelectItem = (product: any) => {
    if (!currentPosition) return;

    // 같은 위치의 기존 아이템 제거하고 새 아이템 추가
    setFittedItems(prev => [
      ...prev.filter(item => item.position !== currentPosition),
      {
        position: currentPosition,
        productId: product.id,
        imageUrl: product.thumnail,
      }
    ]);

    setShowSelectionModal(false);
    setCurrentPosition(null);
  };

  // 탭별 필터링된 상품 목록
  const getFilteredProducts = () => products;

  // 특정 위치에 피팅된 아이템 찾기
  const getFittedItem = (position: 'top' | 'bottom' | 'outer' | 'shoes' | 'accessories') => {
    return fittedItems.find(item => item.position === position);
  };

  return (
    <div className="min-h-screen bg-white max-w-md mx-auto pb-20">
      {/* Header */}
      <Header title="가상 피팅" showLogo={false} />

      {/* Main Content */}
      <div className="pt-[60px] px-6">
        {/* Subtitle */}
        <p className="text-sm text-gray-500 mb-3">시로 님에게 어울리는 코디를 확인하세요</p>

        {/* Avatar Display with Fitted Items */}
        <div className="mb-3">
          <div className="relative bg-[#F4F7F8] rounded-2xl overflow-hidden h-[320px] flex items-center justify-center">
            {/* Base Avatar */}
            <img
              src={AVATAR_IMAGE}
              alt="Avatar"
              className="absolute inset-0 w-full h-full object-cover"
            />

            {/* Fitted Items Overlay */}
            {getFittedItem('outer') && (
              <div className="absolute inset-0 pointer-events-none">
                <img
                  src={getFittedItem('outer')!.imageUrl}
                  alt="Outer"
                  className="absolute top-[20%] left-[20%] w-[60%] h-auto object-contain mix-blend-multiply"
                />
              </div>
            )}
            {getFittedItem('top') && (
              <div className="absolute inset-0 pointer-events-none">
                <img
                  src={getFittedItem('top')!.imageUrl}
                  alt="Top"
                  className="absolute top-[25%] left-[25%] w-[50%] h-auto object-contain mix-blend-multiply"
                />
              </div>
            )}
            {getFittedItem('bottom') && (
              <div className="absolute inset-0 pointer-events-none">
                <img
                  src={getFittedItem('bottom')!.imageUrl}
                  alt="Bottom"
                  className="absolute top-[50%] left-[25%] w-[50%] h-auto object-contain mix-blend-multiply"
                />
              </div>
            )}
            {getFittedItem('shoes') && (
              <div className="absolute inset-0 pointer-events-none">
                <img
                  src={getFittedItem('shoes')!.imageUrl}
                  alt="Shoes"
                  className="absolute bottom-[5%] left-[30%] w-[40%] h-auto object-contain mix-blend-multiply"
                />
              </div>
            )}
          </div>
        </div>

        {/* Try Virtual Fitting Button */}
        <div className="mb-4">
          <button
            onClick={() => setShowSelectionModal(true)}
            className="w-full bg-[#54738C] text-white py-4 rounded-xl text-lg font-bold hover:bg-[#54738C]/90 transition-colors"
          >
            가상피팅 해보기
          </button>
        </div>

        {/* Currently Fitted Items */}
        {fittedItems.length > 0 && (
          <div className="mb-6">
            <h3 className="text-base font-semibold text-gray-900 mb-3">착용 중인 아이템</h3>
            <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
              {fittedItems.map((item) => (
                <div key={item.position} className="flex-shrink-0 w-20 h-20 bg-[#F4F7F8] rounded-lg overflow-hidden relative">
                  <img
                    src={item.imageUrl}
                    alt={item.position}
                    className="w-full h-full object-cover"
                  />
                  <button
                    onClick={() => setFittedItems(prev => prev.filter(i => i.position !== item.position))}
                    className="absolute top-1 right-1 w-5 h-5 bg-black/50 rounded-full flex items-center justify-center"
                  >
                    <X size={12} className="text-white" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Navigation */}
      <BottomNav currentPage="fitting" />

      {/* Selection Modal */}
      {showSelectionModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end max-w-md mx-auto">
          <div className="bg-white w-full rounded-t-3xl p-6 max-h-[80vh] overflow-y-auto animate-slide-up">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-900">아이템 선택</h2>
              <button
                onClick={() => {
                  setShowSelectionModal(false);
                  setCurrentPosition(null);
                }}
                className="w-8 h-8 flex items-center justify-center hover:bg-gray-100 rounded-full transition-colors"
              >
                <X className="w-6 h-6 text-gray-500" />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex gap-2 mb-4">
              <button
                onClick={() => setSelectedTab('all')}
                className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${selectedTab === 'all' ? 'bg-[#54738C] text-white' : 'bg-[#F4F7F8] text-gray-700'
                  }`}
              >
                전체 목록
              </button>
              <button
                onClick={() => setSelectedTab('wishlist')}
                className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${selectedTab === 'wishlist' ? 'bg-[#54738C] text-white' : 'bg-[#F4F7F8] text-gray-700'
                  }`}
              >
                찜 목록
              </button>
              <button
                onClick={() => setSelectedTab('closet')}
                className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${selectedTab === 'closet' ? 'bg-[#54738C] text-white' : 'bg-[#F4F7F8] text-gray-700'
                  }`}
              >
                내 옷장
              </button>
            </div>

            {/* Product Grid */}
            <div className="grid grid-cols-3 gap-3">
              {getFilteredProducts().map((product) => (
                <button
                  key={product.id}
                  onClick={() => handleSelectItem(product)}
                  className="aspect-square bg-[#F4F7F8] rounded-lg overflow-hidden hover:ring-2 hover:ring-[#54738C] transition-all"
                >
                  <img
                    src={product.thumnail}
                    alt={product.productName}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Floating Chat Button */}
      <button
        onClick={() => navigate('/chat')}
        className="fixed bottom-24 right-6 w-14 h-14 bg-[#2281B9] rounded-full shadow-lg flex items-center justify-center hover:bg-[#2281B9]/90 transition-colors z-50"
      >
        <MessageCircle className="w-6 h-6 text-white" />
      </button>

      <style>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        @keyframes slide-up {
          from {
            transform: translateY(100%);
          }
          to {
            transform: translateY(0);
          }
        }
        .animate-slide-up {
          animation: slide-up 0.3s ease-out;
        }
      `}</style>
    </div>
  );
}
