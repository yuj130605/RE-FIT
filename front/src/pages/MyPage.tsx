import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { useSelector } from "react-redux";
import { ChevronRight, Settings, Heart, ShoppingBag, DollarSign, MessageCircle, Camera, User } from "lucide-react";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import { 
  getUserProfileApi, 
  updateUserAvatarApi, 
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
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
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

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && userId) {
      setIsUploadingAvatar(true);

      try {
        // Optimistic update for preview
        const reader = new FileReader();
        reader.onloadend = () => {
          setAvatarImage(reader.result as string);
        };
        reader.readAsDataURL(file);

        await updateUserAvatarApi(userId, file);
        alert("아바타 생성 요청이 접수되었습니다. 완성이 되면 반영됩니다.");
        
      } catch (apiError) {
        console.error("Failed to upload avatar", apiError);
        alert("프로필 이미지 업로드에 실패했습니다.");
        // Revert to original if needed, but for now just keep previous state found in profile?
        if (userProfile?.avatarUrl) {
            setAvatarImage(userProfile.avatarUrl);
        } else {
            setAvatarImage(null);
        }
      } finally {
        setIsUploadingAvatar(false);
      }
    }
  };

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
        <div className="bg-white px-6 py-6">
          <div className="flex flex-col md:flex-row gap-6 mb-6">
            {/* Avatar - 모바일: 전체 너비 / PC: 고정 너비 */}
            <div className="relative w-full md:w-48 flex-shrink-0 mx-auto">
              {/* Hidden file input (not triggered by avatar click) */}
              <input
                type="file"
                accept="image/*"
                onChange={handleAvatarChange}
                className="hidden"
                id="avatar-upload"
                disabled={isUploadingAvatar}
              />
              {/* Aspect Ratio Container for Avatar */}
              <div className="block w-full max-w-full aspect-[3/4] md:w-48 bg-[#54738C]/10 rounded-2xl flex items-center justify-center overflow-hidden relative group mx-auto">
                {avatarImage ? (
                  <>
                    <img
                      src={avatarImage}
                      alt="Avatar"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <Camera className="w-8 h-8 text-white" />
                    </div>
                  </>
                ) : (
                  <>
                    <User className="w-20 h-20 text-[#54738C]" />
                    <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <Camera className="w-8 h-8 text-white" />
                    </div>
                  </>
                )}
                {isUploadingAvatar && (
                  <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white" />
                  </div>
                )}
              </div>
              <button
                onClick={() => navigate("/onboarding/create-avatar", { state: { isEditMode: true } })}
                className="absolute bottom-4 right-4 bg-white/80 p-2 rounded-full shadow-sm z-10 hover:bg-white transition-colors"
                title="AI 아바타 생성"
              >
                <Settings className="w-5 h-5 text-gray-700" />
              </button>
            </div>

            {/* User Info - 오른쪽 (모바일: 아래쪽) */}
            <div className="flex-1 flex flex-col w-full min-w-0">
              <div className="flex flex-col items-center md:items-start text-center md:text-left w-full">
                <h2 className="text-2xl font-bold text-gray-900 mb-2 break-words w-full px-2 md:px-0">
                  {userProfile.nickname}
                </h2>

                {/* Body Type Info */}
                <div className="mb-3">
                  <span className="bg-[#54738C]/10 text-[#54738C] text-sm font-medium px-4 py-1.5 rounded-full inline-block">
                    {userProfile.bodyTypeName || "체형 정보 없음"}
                  </span>
                </div>

                {/* Height & Weight */}
                <div className="flex items-center gap-4 text-sm text-gray-600 mb-4 justify-center md:justify-start">
                  <span>키 {userProfile.height ? `${userProfile.height}cm` : "-"}</span>
                  <div className="w-px h-3 bg-gray-300"></div>
                  <span>몸무게 {userProfile.weight ? `${userProfile.weight}kg` : "-"}</span>
                </div>

                {/* Style Tags */}
                <div className="flex flex-wrap gap-2 mb-6 justify-center md:justify-start w-full">
                  {userStyles.length > 0 ? (
                    userStyles.map((style, index) => (
                      <span
                        key={index}
                        className="text-gray-700 text-xs font-medium px-3 py-1.5 rounded-full bg-gray-100 whitespace-nowrap"
                      >
                        #{style}
                      </span>
                    ))
                  ) : (
                    <span className="text-gray-400 text-xs">선호 스타일 없음</span>
                  )}
                </div>
              </div>

              {/* Edit Profile Button */}
              <button
                onClick={() => navigate("/edit-profile")}
                className="w-full mt-auto px-4 py-3 border border-gray-300 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 flex items-center justify-center gap-2 transition-colors">
                <User size={16} />
                프로필 수정
              </button>
            </div>
          </div>
        </div>

        {/* Menu List */}
        <div className="bg-white px-6 py-4 mt-2">
          <button
            onClick={() => navigate("/wishlist")}
            className="w-full flex items-center justify-between py-4 border-b border-gray-100"
          >
            <div className="flex items-center gap-3">
              <Heart className="w-5 h-5 text-gray-600" />
              <span className="text-base font-medium text-gray-900">관심상품</span>
            </div>
            <ChevronRight className="w-5 h-5 text-gray-400" />
          </button>

          <button
            onClick={() => navigate("/purchase-bids")}
            className="w-full flex items-center justify-between py-4 border-b border-gray-100">
            <div className="flex items-center gap-3">
              <ShoppingBag className="w-5 h-5 text-gray-600" />
              <span className="text-base font-medium text-gray-900">구매 내역</span>
            </div>
            <ChevronRight className="w-5 h-5 text-gray-400" />
          </button>

          <button
            onClick={() => navigate("/sales-history")}
            className="w-full flex items-center justify-between py-4 border-b border-gray-100">
            <div className="flex items-center gap-3">
              <DollarSign className="w-5 h-5 text-gray-600" />
              <span className="text-base font-medium text-gray-900">판매 내역</span>
            </div>
            <ChevronRight className="w-5 h-5 text-gray-400" />
          </button>

          <button
            onClick={() => navigate("/settings")}
            className="w-full flex items-center justify-between py-4 border-b border-gray-100">
            <div className="flex items-center gap-3">
              <Settings className="w-5 h-5 text-gray-600" />
              <span className="text-base font-medium text-gray-900">설정</span>
            </div>
            <ChevronRight className="w-5 h-5 text-gray-400" />
          </button>
        </div>

        {/* Floating Chat Button */}
        <button
          onClick={() => navigate("/chat")}
          className="fixed bottom-24 right-6 w-14 h-14 bg-[#54738C] rounded-full shadow-lg flex items-center justify-center hover:bg-[#54738C]/90 transition-colors z-50"
        >
          <MessageCircle className="w-6 h-6 text-white" />
        </button>

        {/* Bottom Navigation */}
        <BottomNav currentPage="myPage" />
      </div>
    </div>
  );
}