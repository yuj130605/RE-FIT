import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { useSelector } from "react-redux";
import { ChevronRight, Settings, Heart, ShoppingBag, DollarSign } from "lucide-react";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import FloatingChatButton from "@/components/FloatingChatButton";
import { 
  getUserProfileApi, 
  getUserPreferenceStylesApi 
} from "@/api/user";
import { getStylesApi } from "@/api/metadata";
import type { UserProfileResponse } from "@/types/user";
import type { RootState } from "@/store";
import type { StyleOrBodyTypeResponse } from "@/types/metadata";

export default function MyPage() {
  const navigate = useNavigate();
  const userId = useSelector((state: RootState) => state.auth.userId);
  
  const [userProfile, setUserProfile] = useState<UserProfileResponse | null>(null);
  const [avatarImage, setAvatarImage] = useState<string | null>(null);
  const [userStyles, setUserStyles] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) {
      // If no user logic, redirect or just return (Protected route should handle this eventually)
      navigate("/login");
      return;
    }

    const fetchData = async () => {
      try {
        setLoading(true);
        // 1. Fetch Profile (includes avatarUrl)
        const profile = await getUserProfileApi(userId);
        setUserProfile(profile);
        setAvatarImage(profile.avatarUrl || null);

        // 2. Fetch User Preference Styles (IDs) and All Styles (Metadata)
        const [userPref, allStyles] = await Promise.all([
          getUserPreferenceStylesApi(userId),
          getStylesApi()
        ]);

        // Map IDs to Names
        if (userPref && userPref.styleIds && allStyles) {
          const styleMap = new Map<number, string>();
          allStyles.forEach((s: StyleOrBodyTypeResponse) => styleMap.set(s.id, s.name));
          
          const styleNames = userPref.styleIds
            .map((id) => styleMap.get(id))
            .filter((name): name is string => !!name);
            
          setUserStyles(styleNames);
        }

      } catch (error) {
        console.error("Failed to fetch user data", error);
        // Fallback for avatar if needed or just show error state
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [userId, navigate]);



  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#54738C]" />
      </div>
    );
  }

  if (!userProfile) {
     return <div className="min-h-screen flex items-center justify-center">사용자 정보를 불러올 수 없습니다.</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50 max-w-md mx-auto pb-20">
      {/* Header */}
      <Header title="RE:FIT" showLogo={true} />

      {/* Main Content */}
      <div className="pt-[60px]">
        {/* Profile Section */}
        <div className="bg-white px-5 py-6">
          <div className="flex gap-4">
            {/* Left: Avatar Column */}
            <div className="w-[45%] flex-shrink-0 flex flex-col gap-2">
              <div className="relative group">
                <div className="w-full aspect-[2/5.6] bg-[#F4F7F8] rounded-2xl flex items-center justify-center overflow-hidden border border-gray-100 shadow-sm relative">
                  {avatarImage ? (
                    <img
                      src={avatarImage}
                      alt="Avatar"
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-1">
                      <div className="w-12 h-12 bg-gray-50 rounded-full flex items-center justify-center">
                        <span className="text-lg text-gray-300">?</span>
                      </div>
                      <span className="text-[10px] text-gray-400 font-medium">아바타 없음</span>
                    </div>
                  )}
                </div>
                <button
                  onClick={() => navigate("/onboarding/create-avatar", { state: { isEditMode: true } })}
                  className="absolute -bottom-1 -right-1 bg-white p-2 rounded-full shadow-md border border-gray-100 hover:scale-105 transition-transform"
                  title="AI 아바타 생성"
                >
                  <Settings className="w-4 h-4 text-[#54738C]" />
                </button>
              </div>

              {/* Profile Edit Button moved here to be below avatar if needed, or I'll keep it on the right? 
                  Let's put it on the right to keep the left purely visual. */}
              
              {/* Style Tags centered below avatar or on the right? 
                  User said "empty space on the right", let's move everything useful to the right. */}
            </div>

            {/* Right: Info & Menu Column */}
            <div className="flex-1 flex flex-col min-w-0 justify-between py-1">
              {/* User Header & Styles */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <h2 className="text-xl font-bold text-gray-900 truncate">
                    {userProfile.nickname}
                  </h2>
                  <button 
                    onClick={() => navigate("/edit-profile")}
                    className="p-1.5 hover:bg-gray-100 rounded-full transition-colors"
                  >
                    <ChevronRight className="w-5 h-5 text-gray-400" />
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5 items-center mb-2">
                  <span className="text-[11px] font-semibold text-[#54738C] bg-[#54738C]/10 px-2 py-0.5 rounded">
                    {userProfile.bodyTypeName || "체형 미설정"}
                  </span>
                  <span className="text-[10px] text-gray-400 leading-none">
                    {userProfile.height}cm · {userProfile.weight}kg
                  </span>
                </div>

                {/* Preferred Styles moved here */}
                <div className="flex flex-wrap gap-1 mb-4">
                   {userStyles.length > 0 ? (
                      userStyles.map((style, index) => (
                        <span
                          key={index}
                          className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-gray-50 border border-gray-100 text-gray-500"
                        >
                          #{style}
                        </span>
                      ))
                    ) : (
                      <span className="text-[10px] text-gray-400 italic">선호 스타일을 설정해보세요</span>
                    )}
                </div>
              </div>

              {/* Compact Menu List aligned to bottom */}
              <div className="space-y-1.5 mt-auto">
                <button
                  onClick={() => navigate("/wishlist")}
                  className="w-full flex items-center gap-3 p-2 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors group"
                >
                  <div className="p-1.5 bg-pink-50 rounded-lg group-hover:scale-110 transition-transform">
                    <Heart className="w-3.5 h-3.5 text-pink-500 fill-pink-500" />
                  </div>
                  <span className="text-[13px] font-medium text-gray-700">관심상품</span>
                </button>

                <button
                  onClick={() => navigate("/purchase-bids")}
                  className="w-full flex items-center gap-3 p-2 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors group"
                >
                  <div className="p-1.5 bg-blue-50 rounded-lg group-hover:scale-110 transition-transform">
                    <ShoppingBag className="w-3.5 h-3.5 text-blue-500" />
                  </div>
                  <span className="text-[13px] font-medium text-gray-700">구매 내역</span>
                </button>

                <button
                  onClick={() => navigate("/sales-history")}
                  className="w-full flex items-center gap-3 p-2 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors group"
                >
                  <div className="p-1.5 bg-green-50 rounded-lg group-hover:scale-110 transition-transform">
                    <DollarSign className="w-3.5 h-3.5 text-green-600" />
                  </div>
                  <span className="text-[13px] font-medium text-gray-700">판매 내역</span>
                </button>

                <button
                  onClick={() => navigate("/settings")}
                  className="w-full flex items-center gap-3 p-2 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors group"
                >
                  <div className="p-1.5 bg-gray-200 rounded-lg group-hover:rotate-45 transition-transform">
                    <Settings className="w-3.5 h-3.5 text-gray-600" />
                  </div>
                  <span className="text-[13px] font-medium text-gray-700">설정</span>
                </button>
              </div>
            </div>
          </div>
        </div>



        {/* Floating Chat Button */}
        <FloatingChatButton />

        {/* Bottom Navigation */}
        <BottomNav currentPage="myPage" />
      </div>
    </div>
  );
}