import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { ChevronRight, UserX, AlertTriangle } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import type { RootState } from "@/store";
import { logout } from "@/features/auth/authSlice";
import { deleteAccountApi } from "@/api/user";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";

export default function Settings() {
  const navigate = useNavigate();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => {
        setToastMessage("");
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  const handleDeleteAccount = () => {
    setShowDeleteConfirm(true);
  };

  // Redux
  const dispatch = useDispatch();
  const userId = useSelector((state: RootState) => state.auth.userId);

  const confirmDeleteAccount = async () => {
    if (!userId) {
      setToastMessage("로그인 정보가 없습니다.");
      return;
    }

    try {
      await deleteAccountApi(userId, {});
      setToastMessage("계정이 삭제되었습니다.");

      // 로그아웃 처리 및 이동
      dispatch(logout());
      setShowDeleteConfirm(false);

      setTimeout(() => {
        navigate("/login");
      }, 1000);
    } catch (error) {
      console.error("Failed to delete account", error);
      setToastMessage("계정 삭제에 실패했습니다.");
      setShowDeleteConfirm(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 max-w-md mx-auto">
      {/* Header */}
      <Header
        title="설정"
        showBackButton={true}
        showLogo={false}
      />

      {/* Content */}
      <div className="pt-[60px] mt-2">
        {/* 계정 관리 섹션 */}
        <div className="bg-white px-6 py-4">
          <h2 className="text-base font-bold text-gray-900 mb-4">계정 관리</h2>

          {/* 회원 탈퇴 */}
          <button
            onClick={handleDeleteAccount}
            className="w-full flex items-center justify-between py-4"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-red-50 rounded-full flex items-center justify-center">
                <UserX className="w-5 h-5 text-red-600" />
              </div>
              <span className="text-sm font-medium text-red-600">회원 탈퇴</span>
            </div>
            <ChevronRight className="w-5 h-5 text-gray-400" />
          </button>
        </div>



        {/* 앱 정보 섹션 */}
        <div className="bg-white px-6 py-4 mt-2">
          <h2 className="text-base font-bold text-gray-900 mb-4">앱 정보</h2>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">버전</span>
              <span className="text-sm font-medium text-gray-900">1.0.0</span>
            </div>
          </div>
        </div>
      </div>

      {/* 회원 탈퇴 확인 모달 */}
      {showDeleteConfirm && (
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
                  onClick={() => setShowDeleteConfirm(false)}
                  className="flex-1 py-3 border border-gray-300 rounded-xl font-medium text-gray-700 hover:bg-gray-50"
                >
                  취소
                </button>
                <button
                  onClick={confirmDeleteAccount}
                  className="flex-1 py-3 bg-red-600 text-white rounded-xl font-medium hover:bg-red-700"
                >
                  탈퇴하기
                </button>
              </div>
            </div>
          </div>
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
      <BottomNav />
    </div>
  );
}