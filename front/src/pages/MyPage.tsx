import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { ChevronRight, Settings, Heart, Tag, ShoppingBag, MessageSquare, Edit, Camera, User, DollarSign, MessageCircle } from "lucide-react";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import { getUserProfileApi, getUserAvatarApi, updateUserAvatarApi } from "@/api/userApi";
import type { UserProfile } from "@/types/userTypes";

const mockAvatar = "https://img1.daumcdn.net/thumb/R1280x0/?scode=mtistory2&fname=https%3A%2F%2Fblog.kakaocdn.net%2Fdna%2Fb3VZlg%2FdJMcaaxmNRM%2FAAAAAAAAAAAAAAAAAAAAAFVjp7j_zlLmoBPOcxgzTw30fM3g7EiXvxBPE7NXv8C-%2Fimg.png%3Fcredential%3DyqXZFxpELC7KVnFOS48ylbz2pIh7yKj8%26expires%3D1769871599%26allow_ip%3D%26allow_referer%3D%26signature%3DyY6TjXsOEgYPJRHGpBpLJxXlJa8%253D";

export default function MyPage() {
  const navigate = useNavigate();
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [avatarImage, setAvatarImage] = useState<string>(mockAvatar);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  // TODO: 실제 userId를 가져와야 함
  const userId = 1; // Mock userId

  useEffect(() => {
    const fetchData = async () => {
      try {
        const profile = await getUserProfileApi(userId);
        setUserProfile(profile);

        const avatarData = await getUserAvatarApi(userId);
        setAvatarImage(avatarData.avatarUrl);
      } catch (error) {
        // API 미연결 시 mock 데이터로 fallback (조용히 처리)
        setUserProfile({
          userId: 1,
          email: "test@test.com",
          nickname: "패션러버",
          gender: "M",
          height: 175.5,
          weight: 72.0,
          bodyTypeId: 1,
          bodyTypeName: "표준 체형",
          avatarUrl: mockAvatar,
          createdAt: "2024-01-01T12:00:00"
        });
        setAvatarImage(mockAvatar);
      }
    };

    fetchData();
  }, []);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setIsUploadingAvatar(true);

      try {
        const result = await updateUserAvatarApi(userId, file);
        setAvatarImage(result.avatarUrl);
      } catch (apiError) {
        // API 미연결 시 로컬 이미지로 미리보기
        const reader = new FileReader();
        reader.onloadend = () => {
          setAvatarImage(reader.result as string);
        };
        reader.readAsDataURL(file);
      } finally {
        setIsUploadingAvatar(false);
      }
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 max-w-md mx-auto pb-20">
      {/* Header */}
      <Header title="RE:FIT" showLogo={true} />

      {/* Main Content */}
      <div className="pt-[60px]">
        {/* Profile Section */}
        <div className="bg-white px-6 py-6">
          <div className="flex gap-4 mb-6">
            {/* Avatar - 왼쪽 큰 전신 사진 */}
            <button
              onClick={() => navigate("/createAvatar")}
              className="relative flex-shrink-0"
            >
              <div className="w-48 h-[413px] bg-[#54738C]/10 rounded-2xl flex items-center justify-center overflow-hidden relative group cursor-pointer">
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
              </div>
            </button>

            {/* User Info - 오른쪽 */}
            <div className="flex-1 flex flex-col">
              <h2 className="text-2xl font-bold text-gray-900 mb-3">
                {userProfile?.nickname || "패션러버"}
              </h2>

              {/* Body Type Info */}
              <div className="flex items-center gap-2 mb-3 pt-[0px] pr-[0px] pb-[0px] pl-[8px] p-[0px]">
                <span className="bg-[#54738C]/10 text-[#54738C] text-sm font-medium px-3 py-1.5 rounded-full">
                  {userProfile?.bodyTypeName || "표준 체형"}
                </span>
              </div>

              {/* Height & Weight */}
              <div className="flex items-center gap-4 text-sm text-gray-600 mb-[16px] mt-[0px] mr-[0px] ml-[8px]">
                <span>키 {userProfile?.height || 175.5}cm</span>
                <span>몸무게 {userProfile?.weight || 72}kg</span>
              </div>

              {/* Style Tags */}
              <div className="flex flex-wrap gap-2 mb-auto">
                {["미니멀", "스트릿"].map((style, index) => (
                  <span
                    key={index}
                    className="text-gray-700 text-xs font-medium px-3 py-1.5 rounded-full"
                  >
                    #{style}
                  </span>
                ))}
              </div>

              {/* Edit Profile Button */}
              <button
                onClick={() => navigate("/edit-profile")}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 mt-4">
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
            className="w-full flex items-center justify-between py-4">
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