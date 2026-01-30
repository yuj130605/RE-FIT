import { useState } from "react";
import { useNavigate } from "react-router";
import { ChevronRight, ChevronLeft, LogOut, Camera, Image, UserX, AlertTriangle, MessageCircle } from "lucide-react";

export default function Settings() {
  const navigate = useNavigate();
  const [cameraPermission, setCameraPermission] = useState<boolean>(true);
  const [albumPermission, setAlbumPermission] = useState<boolean>(true);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const handleCameraPermissionToggle = () => {
    setCameraPermission(!cameraPermission);
    // 실제 앱에서는 여기서 네이티브 권한 요청
  };

  const handleAlbumPermissionToggle = () => {
    setAlbumPermission(!albumPermission);
    // 실제 앱에서는 여기서 네이티브 권한 요청
  };

  const handleDeleteAccount = () => {
    setShowDeleteConfirm(true);
  };

  const confirmDeleteAccount = () => {
    // 실제로는 여기서 계정 삭제 API 호출
    alert("계정이 삭제되었습니다.");
    navigate("/login");
  };

  const handleLogout = () => {
    if (confirm("로그아웃 하시겠습니까?")) {
      // TODO: 로그아웃 로직
      navigate("/login");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 max-w-md mx-auto">
      {/* Header */}
      <div className="bg-white px-4 py-4 shadow-sm flex items-center sticky top-0 z-10">
        <button onClick={() => navigate("/")} className="p-2 -ml-2">
          <ChevronLeft className="w-6 h-6 text-gray-900" />
        </button>
        <h1 className="text-lg font-bold text-gray-900 ml-2">설정</h1>
      </div>

      {/* Content */}
      <div className="mt-2">
        {/* 권한 설정 섹션 */}
        <div className="bg-white px-6 py-4">
          <h2 className="text-base font-bold text-gray-900 mb-4">권한 설정</h2>
          
          {/* 카메라 권한 */}
          <div className="flex items-center justify-between py-4 border-b border-gray-100">
            <div className="flex items-center gap-3 flex-1">
              <div className="w-10 h-10 bg-[#54738C]/10 rounded-full flex items-center justify-center">
                <Camera className="w-5 h-5 text-[#54738C]" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-900">카메라 접근</p>
                <p className="text-xs text-gray-500 mt-1">상품 촬영 및 프로필 사진 변경에 필요합니다</p>
              </div>
            </div>
            <button
              onClick={handleCameraPermissionToggle}
              className={`relative w-12 h-6 rounded-full transition-colors ${
                cameraPermission ? "bg-[#54738C]" : "bg-gray-300"
              }`}
            >
              <div
                className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
                  cameraPermission ? "translate-x-6" : ""
                }`}
              />
            </button>
          </div>

          {/* 앨범 권한 */}
          <div className="flex items-center justify-between py-4">
            <div className="flex items-center gap-3 flex-1">
              <div className="w-10 h-10 bg-[#54738C]/10 rounded-full flex items-center justify-center">
                <Image className="w-5 h-5 text-[#54738C]" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-900">앨범 접근</p>
                <p className="text-xs text-gray-500 mt-1">저장된 사진으로 상품을 등록할 수 있습니다</p>
              </div>
            </div>
            <button
              onClick={handleAlbumPermissionToggle}
              className={`relative w-12 h-6 rounded-full transition-colors ${
                albumPermission ? "bg-[#54738C]" : "bg-gray-300"
              }`}
            >
              <div
                className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
                  albumPermission ? "translate-x-6" : ""
                }`}
              />
            </button>
          </div>
        </div>

        {/* 계정 관리 섹션 */}
        <div className="bg-white px-6 py-4 mt-2">
          <h2 className="text-base font-bold text-gray-900 mb-4">계정 관리</h2>
          
          {/* 로그아웃 */}
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-between py-4 border-b border-gray-100"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-orange-50 rounded-full flex items-center justify-center">
                <LogOut className="w-5 h-5 text-orange-600" />
              </div>
              <span className="text-sm font-medium text-gray-900">로그아웃</span>
            </div>
            <ChevronRight className="w-5 h-5 text-gray-400" />
          </button>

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
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">서비스 약관</span>
              <ChevronRight className="w-5 h-5 text-gray-400" />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">개인정보 처리방침</span>
              <ChevronRight className="w-5 h-5 text-gray-400" />
            </div>
          </div>
        </div>
      </div>

      {/* 회원 탈퇴 확인 모달 */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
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

      {/* Floating Chat Button */}
      <button
        onClick={() => navigate("/chat")}
        className="fixed bottom-6 right-6 w-14 h-14 bg-[#2281B9] rounded-full shadow-lg flex items-center justify-center hover:bg-[#2281B9]/90 transition-colors z-40"
      >
        <MessageCircle className="w-6 h-6 text-white" />
      </button>
    </div>
  );
}