import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router";
import { useSelector } from "react-redux";
import { ChevronRight, User, Heart, ShoppingBag, ShoppingCart, TrendingUp, Settings, Inbox, Trash2, UserX, AlertTriangle, Lock } from "lucide-react";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import ConfirmModal from "@/components/ConfirmModal";
import FloatingChatButton from "@/components/FloatingChatButton";
import {
  getUserProfileApi,
  getUserPreferenceStylesApi,
  deleteUserAvatarApi,
  deleteAccountApi
} from "@/api/user";
import { useDispatch } from "react-redux";
import { logout } from "@/features/auth/authSlice";
import { getStylesApi } from "@/api/metadata";
import type { UserProfileResponse } from "@/types/user";
import type { RootState } from "@/store";
import type { StyleOrBodyTypeResponse } from "@/types/metadata";

export default function MyPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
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
        // Cache busting: 동일 URL이라도 브라우저가 새 이미지를 가져오도록 타임스탬프 추가
        setAvatarImage(profile.avatarUrl ? `${profile.avatarUrl}?t=${Date.now()}` : null);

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
  }, [userId, navigate, location.search]);

  const [showDeleteAvatarConfirm, setShowDeleteAvatarConfirm] = useState(false);
  const [showWithdrawalConfirm, setShowWithdrawalConfirm] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => {
        setToastMessage("");
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  const handleDeleteAvatarClick = () => {
    if (!userId || !avatarImage) return;
    setShowDeleteAvatarConfirm(true);
  };

  const confirmDeleteAvatar = async () => {
    try {
      setLoading(true);
      await deleteUserAvatarApi(userId!); // userId is checked before opening modal
      setAvatarImage(null);
      if (userProfile) {
        setUserProfile({ ...userProfile, avatarUrl: undefined });
      }
      window.location.reload();
    } catch (error) {
      console.error("Failed to delete avatar", error);
      alert("아바타 삭제에 실패했습니다.");
    } finally {
      setLoading(false);
      setShowDeleteAvatarConfirm(false);
    }
  };

  const confirmWithdrawal = async () => {
    if (!userId) return;

    try {
      setLoading(true);
      await deleteAccountApi(userId, {});
      setToastMessage("계정이 삭제되었습니다.");

      // 로그아웃 처리 및 이동
      dispatch(logout());
      setShowWithdrawalConfirm(false);

      setTimeout(() => {
        navigate("/login");
      }, 1000);
    } catch (error) {
      console.error("Failed to delete account", error);
      setToastMessage("계정 삭제에 실패했습니다.");
      setShowWithdrawalConfirm(false);
    } finally {
      setLoading(false);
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

      <ConfirmModal
        isOpen={showDeleteAvatarConfirm}
        onClose={() => setShowDeleteAvatarConfirm(false)}
        onConfirm={confirmDeleteAvatar}
        title="아바타 삭제"
        message="현재 아바타가 삭제되고 기본 아바타로 변경됩니다."
        confirmLabel="삭제"
        variant="danger"
      />

      {/* Withdrawal Confirmation Modal */}
      {showWithdrawalConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100] p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6">
            <div className="flex flex-col items-center text-center">
              <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mb-4">
                <AlertTriangle className="w-8 h-8 text-red-600" />
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">정말 탈퇴하시겠어요?</h3>
              <p className="text-sm text-gray-600 mb-6">
                탈퇴하시면 모든 데이터가 삭제되며,
                <br />
                복구할 수 없습니다.
              </p>
              <div className="flex gap-3 w-full">
                <button
                  onClick={() => setShowWithdrawalConfirm(false)}
                  className="flex-1 py-3 border border-gray-300 rounded-xl font-medium text-gray-700 hover:bg-gray-50"
                >
                  취소
                </button>
                <button
                  onClick={confirmWithdrawal}
                  className="flex-1 py-3 bg-red-600 text-white rounded-xl font-medium hover:bg-red-700"
                >
                  탈퇴하기
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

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
                      className="w-full h-full object-cover object-top"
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
              </div>

              {/* Profile Edit Button moved here to be below avatar if needed, or I'll keep it on the right? 
                  Let's put it on the right to keep the left purely visual. */}

              {/* Style Tags centered below avatar or on the right? 
                  User said "empty space on the right", let's move everything useful to the right. */}
            </div>

            {/* Right: Info & Menu Column */}
            <div className="flex-1 flex flex-col min-w-0 py-1 h-full">
              {/* User Header & Styles */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <h2 className="text-xl font-bold text-gray-900 truncate">
                    {userProfile.nickname}
                  </h2>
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


              {/* Edit Profile Button */}
              <div className="mt-auto flex flex-col gap-2">
                <button
                  onClick={() => navigate("/edit-profile")}
                  className="w-full py-2.5 border border-gray-200 rounded-2xl text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
                >
                  <Settings size={16} />
                  프로필 수정
                </button>
                <button
                  onClick={() => navigate("/onboarding/create-avatar", { state: { isEditMode: true } })}
                  className="w-full py-2.5 border border-gray-200 rounded-2xl text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
                >
                  <User size={16} />
                  아바타 수정
                </button>
                {avatarImage && (
                  <button
                    onClick={handleDeleteAvatarClick}
                    className="w-full py-2.5 border border-red-100 rounded-2xl text-sm font-medium text-red-500 hover:bg-red-50 transition-colors flex items-center justify-center gap-2"
                  >
                    <Trash2 size={16} />
                    아바타 삭제
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Menu Section */}
        <div className="mt-2 bg-white px-5 py-2">
          <div className="space-y-1">

            <button
              onClick={() => navigate("/purchase-requests")}
              className="w-full flex items-center justify-between p-4 border-b border-gray-50 hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-gray-50 rounded-full flex items-center justify-center text-gray-500">
                  <Inbox size={18} />
                </div>
                <span className="text-sm font-medium text-gray-900">구매요청 목록</span>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-400" />
            </button>

            <button
              onClick={() => navigate("/wishlist")}
              className="w-full flex items-center justify-between p-4 border-b border-gray-50 hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-gray-50 rounded-full flex items-center justify-center text-gray-500">
                  <Heart size={18} />
                </div>
                <span className="text-sm font-medium text-gray-900">관심상품</span>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-400" />
            </button>

            <button
              onClick={() => navigate("/purchase-bids")}
              className="w-full flex items-center justify-between p-4 border-b border-gray-50 hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-gray-50 rounded-full flex items-center justify-center text-gray-500">
                  <ShoppingCart size={18} />
                </div>
                <span className="text-sm font-medium text-gray-900">구매 내역</span>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-400" />
            </button>

            <button
              onClick={() => navigate("/sales-history")}
              className="w-full flex items-center justify-between p-4 border-b border-gray-50 hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-gray-50 rounded-full flex items-center justify-center text-gray-500">
                  <TrendingUp size={18} />
                </div>
                <span className="text-sm font-medium text-gray-900">판매 내역</span>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-400" />
            </button>

            <button
              onClick={() => navigate("/change-password")}
              className="w-full flex items-center justify-between p-4 border-b border-gray-50 hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-gray-50 rounded-full flex items-center justify-center text-gray-500">
                  <Lock size={18} />
                </div>
                <span className="text-sm font-medium text-gray-900">비밀번호 변경</span>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-400" />
            </button>

            <button
              onClick={() => setShowWithdrawalConfirm(true)}
              className="w-full flex items-center justify-between p-4 hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-red-50 rounded-full flex items-center justify-center text-red-500">
                  <UserX size={18} />
                </div>
                <span className="text-sm font-medium text-red-600">회원 탈퇴</span>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-400" />
            </button>
          </div>
        </div>

        {/* Toast Notification */}
        {
          toastMessage && (
            <div className="fixed bottom-24 left-1/2 transform -translate-x-1/2 px-6 py-3 bg-gray-800/90 text-white rounded-full text-sm font-medium shadow-lg z-50 animate-fade-in-up transition-opacity duration-300">
              {toastMessage}
            </div>
          )
        }

        {/* Bottom Navigation */}
        <BottomNav currentPage="myPage" />
      </div>
    </div>
  );
}