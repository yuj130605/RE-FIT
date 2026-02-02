import { ChevronLeft, Share2, Heart, MessageCircle } from "lucide-react";
import { useNavigate, useParams } from "react-router";

interface LookItem {
  id: string;
  name: string;
  price: string;
  image: string;
}

interface Look {
  number: string;
  style: string;
  image: string;
  totalPrice: string;
  items: {
    tops?: LookItem[];
    bottoms?: LookItem[];
    shoes?: LookItem[];
    accessories?: LookItem[];
  };
}

// lookDetails 객체 타입 지정
const lookDetails: Record<string, Look> = {
  "look-1": {
    number: "XIII",
    style: "스트릿",
    image: "https://images.unsplash.com/photo-1490114538077-0a7f8cb49891?w=600&h=900&fit=crop",
    totalPrice: "€2,834.00",
    items: {
      tops: [
        {
          id: "t1",
          name: "OVERSIZED HOODIE",
          price: "€545.00",
          image: "https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=300&h=400&fit=crop",
        },
      ],
      bottoms: [
        {
          id: "b1",
          name: "NYLON QUILTED PANT",
          price: "€907.00",
          image: "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?w=300&h=400&fit=crop",
        },
      ],
      shoes: [
        {
          id: "s1",
          name: "CANVAS SNEAKERS",
          price: "€382.00",
          image: "https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?w=300&h=400&fit=crop",
        },
      ],
      accessories: [
        {
          id: "a1",
          name: "BUCKET HAT",
          price: "€200.00",
          image: "https://images.unsplash.com/photo-1588850561407-ed78c282e89b?w=300&h=400&fit=crop",
        },
      ],
    },
  },
  "look-2": {
    number: "XIV",
    style: "미니멀",
    image: "https://images.unsplash.com/photo-1509631179647-0177331693ae?w=600&h=900&fit=crop",
    totalPrice: "€2,145.00",
    items: {
      tops: [
        {
          id: "t2",
          name: "WHITE TEE",
          price: "€328.00",
          image: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=300&h=400&fit=crop",
        },
      ],
      bottoms: [
        {
          id: "b2",
          name: "SLIM DENIM JEAN",
          price: "€634.00",
          image: "https://images.unsplash.com/photo-1542272604-787c3835535d?w=300&h=400&fit=crop",
        },
      ],
      shoes: [
        {
          id: "s2",
          name: "LEATHER LOAFERS",
          price: "€1,183.00",
          image: "https://images.unsplash.com/photo-1533867617858-e7b97e060509?w=300&h=400&fit=crop",
        },
      ],
    },
  },
};

export default function LookDetail() {
  const navigate = useNavigate();
  const { id } = useParams();
  const look = lookDetails[id as keyof typeof lookDetails] || lookDetails["look-1"];

  return (
    <div className="min-h-screen bg-white max-w-md mx-auto pb-24">
      {/* Hero Image with Header */}
      <div className="relative h-[60vh] bg-gray-800 overflow-hidden">
        <img
          src={look.image}
          alt={`Look ${look.number}`}
          className="w-full h-full object-cover"
        />

        {/* Header Overlay */}
        <div className="absolute top-0 left-0 right-0 p-4 flex items-center justify-between">
          <button
            onClick={() => {
              if (window.history.state && window.history.state.idx > 0) {
                navigate(-1);
              } else {
                navigate("/home", { replace: true });
              }
            }}
            className="w-10 h-10 bg-white bg-opacity-20 rounded-full flex items-center justify-center backdrop-blur-sm"
          >
            <ChevronLeft className="w-6 h-6 text-white" />
          </button>
          <h1 className="text-xl font-bold text-white tracking-wider">
            LOOK {look.number}
          </h1>
          <button className="w-10 h-10 bg-white bg-opacity-20 rounded-full flex items-center justify-center backdrop-blur-sm">
            <Share2 className="w-5 h-5 text-white" />
          </button>
        </div>

        {/* Look Number Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end justify-center pb-12">
          <span className="text-8xl font-bold text-white tracking-wider">
            {look.number}
          </span>
        </div>
      </div>

      {/* Style & Price Info */}
      <div className="px-6 py-6 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-500 mb-1">스타일</p>
            <p className="text-lg font-semibold text-gray-900">{look.style}</p>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-500 mb-1">총 금액</p>
            <p className="text-2xl font-bold text-teal-600">{look.totalPrice}</p>
          </div>
        </div>
      </div>

      {/* Items by Category */}
      <div className="px-6 py-6">
        {/* Tops */}
        {look.items.tops && (
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">TOPS</h2>
            <div className="grid grid-cols-2 gap-4">
              {look.items.tops.map((item) => (
                <div
                  key={item.id}
                  className="text-left group"
                >
                  <div
                    onClick={() => navigate(`/product/${item.id}`)}
                    className="bg-gray-100 rounded-2xl overflow-hidden mb-3 aspect-[3/4] relative cursor-pointer"
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    {/* Wishlist Button */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        // Handle wishlist
                      }}
                      className="absolute top-2 right-2 w-8 h-8 bg-white rounded-full flex items-center justify-center shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Heart className="w-4 h-4 text-gray-600" />
                    </button>
                  </div>
                  <h3 className="text-sm font-bold text-gray-900 mb-1 leading-tight">
                    {item.name}
                  </h3>
                  <p className="text-base font-semibold text-gray-900">
                    {item.price}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Bottoms */}
        {look.items.bottoms && (
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">BOTTOMS</h2>
            <div className="grid grid-cols-2 gap-4">
              {look.items.bottoms.map((item) => (
                <div
                  key={item.id}
                  className="text-left group"
                >
                  <div
                    onClick={() => navigate(`/product/${item.id}`)}
                    className="bg-gray-100 rounded-2xl overflow-hidden mb-3 aspect-[3/4] relative cursor-pointer"
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        // Handle wishlist
                      }}
                      className="absolute top-2 right-2 w-8 h-8 bg-white rounded-full flex items-center justify-center shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Heart className="w-4 h-4 text-gray-600" />
                    </button>
                  </div>
                  <h3 className="text-sm font-bold text-gray-900 mb-1 leading-tight">
                    {item.name}
                  </h3>
                  <p className="text-base font-semibold text-gray-900">
                    {item.price}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Shoes */}
        {look.items.shoes && (
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">SHOES</h2>
            <div className="grid grid-cols-2 gap-4">
              {look.items.shoes.map((item) => (
                <div
                  key={item.id}
                  className="text-left group"
                >
                  <div
                    onClick={() => navigate(`/product/${item.id}`)}
                    className="bg-gray-100 rounded-2xl overflow-hidden mb-3 aspect-[3/4] relative cursor-pointer"
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        // Handle wishlist
                      }}
                      className="absolute top-2 right-2 w-8 h-8 bg-white rounded-full flex items-center justify-center shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Heart className="w-4 h-4 text-gray-600" />
                    </button>
                  </div>
                  <h3 className="text-sm font-bold text-gray-900 mb-1 leading-tight">
                    {item.name}
                  </h3>
                  <p className="text-base font-semibold text-gray-900">
                    {item.price}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Accessories */}
        {look.items.accessories && (
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">ACCESSORIES</h2>
            <div className="grid grid-cols-2 gap-4">
              {look.items.accessories.map((item) => (
                <div
                  key={item.id}
                  className="text-left group"
                >
                  <div
                    onClick={() => navigate(`/product/${item.id}`)}
                    className="bg-gray-100 rounded-2xl overflow-hidden mb-3 aspect-[3/4] relative cursor-pointer"
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        // Handle wishlist
                      }}
                      className="absolute top-2 right-2 w-8 h-8 bg-white rounded-full flex items-center justify-center shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Heart className="w-4 h-4 text-gray-600" />
                    </button>
                  </div>
                  <h3 className="text-sm font-bold text-gray-900 mb-1 leading-tight">
                    {item.name}
                  </h3>
                  <p className="text-base font-semibold text-gray-900">
                    {item.price}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Action Button */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4 max-w-md mx-auto">
        <button className="w-full bg-[#54738C] text-white py-4 rounded-xl font-bold text-lg hover:bg-[#54738C]/90 transition-colors">
          전체 아이템 구매하기
        </button>
      </div>

      {/* Floating Chat Button */}
      <button
        onClick={() => navigate("/chat")}
        className="fixed bottom-24 right-6 w-14 h-14 bg-[#54738C] rounded-full shadow-lg flex items-center justify-center hover:bg-[#435c70] transition-colors z-50"
      >
        <MessageCircle className="w-6 h-6 text-white" />
      </button>
    </div>
  );
}