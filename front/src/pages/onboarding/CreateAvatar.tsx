import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router";
import { useSelector } from "react-redux";
import { Camera, ChevronLeft, Upload } from "lucide-react";
import { updateUserAvatarApi } from "@/api/user";
import refitLogo from "@/assets/REFIT_logo.png";
import type { RootState } from "@/store";

export default function CreateAvatar() {
  const navigate = useNavigate();
  const location = useLocation();
  const userId = useSelector((state: RootState) => state.auth.userId);
  const isEditMode = location.state?.isEditMode || false;

  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    if (!userId) {
      navigate("/login");
    }
  }, [userId, navigate]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setUploadedFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setUploadedImage(reader.result as string);
        // Simulate avatar generation
        setIsGenerating(true);
        setTimeout(() => {
          setIsGenerating(false);
        }, 2000);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleComplete = async () => {
    if (!userId) {
        alert("로그인 정보가 없습니다.");
        navigate("/login");
        return;
    }

    try {
      if (uploadedFile) {
        setIsGenerating(true);

        try {
          await updateUserAvatarApi(userId, uploadedFile);
        } catch (apiError) {
          // API 미연결 시 조용히 진행
        }
      }

      if (isEditMode) {
        navigate("/my-page");
      } else {
        navigate("/home");
      }
    } catch (error) {
      alert("아바타 업로드 중 오류가 발생했습니다. 다시 시도해주세요.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSkip = () => {
    navigate("/home");
  };

  const handleBack = () => {
    navigate("/my-page");
  };

  return (
    <div className="min-h-screen bg-white max-w-md mx-auto flex flex-col">
      {/* Header - Edit Mode */}
      {isEditMode && (
        <div className="fixed top-0 left-0 right-0 bg-white z-50 max-w-md mx-auto border-b border-gray-100">
          <div className="flex items-center justify-between px-4 py-4">
            <button onClick={handleBack} className="w-10 h-10 flex items-center justify-center hover:bg-gray-50 rounded-full transition-colors">
              <ChevronLeft className="w-6 h-6 text-gray-900" />
            </button>
            <h1 className="text-lg font-bold text-gray-900">아바타 수정</h1>
            <div className="w-10"></div>
          </div>
        </div>
      )}

      {/* Progress - Onboarding Mode */}
      {!isEditMode && (
        <div className="px-6 pt-8 pb-4">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-1/3 h-2 bg-[#54738C] rounded-full"></div>
            <div className="w-1/3 h-2 bg-[#54738C] rounded-full"></div>
            <div className="w-1/3 h-2 bg-[#54738C] rounded-full"></div>
          </div>
          <p className="text-sm text-gray-500">3/3 단계</p>
        </div>
      )}

      {/* Header */}
      <div className={`text-center pb-6 px-6 ${isEditMode ? 'pt-20' : 'pt-4'}`}>
        <img src={refitLogo} alt="RE:FIT" className="h-10 mx-auto mb-3" />
        <p className="text-gray-500">나만의 아바타를 만들어보세요</p>
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-8">
        {/* Avatar Display */}
        <div className="mb-8 relative">
          <div className="w-64 h-96 bg-gradient-to-b from-gray-50 to-white rounded-3xl overflow-hidden shadow-lg flex items-center justify-center">
            {isGenerating ? (
              <div className="flex flex-col items-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600 mb-4"></div>
                <p className="text-sm text-gray-500">아바타 생성 중...</p>
              </div>
            ) : uploadedImage ? (
              <img
                src={uploadedImage}
                alt="Avatar"
                className="w-full h-full object-contain"
              />
            ) : (
              <div className="text-center text-gray-400">
                <Camera className="w-16 h-16 mx-auto mb-4" />
                <p className="text-sm">사진을 업로드하면</p>
                <p className="text-sm">아바타가 생성됩니다</p>
              </div>
            )}
          </div>
        </div>

        {/* Upload Button */}
        <label className="w-full max-w-xs">
          <input
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            className="hidden"
          />
          <div className="w-full bg-gray-900 text-white py-4 rounded-2xl font-medium hover:bg-gray-800 transition-colors cursor-pointer flex items-center justify-center gap-2">
            <Upload className="w-5 h-5" />
            사진 업로드
          </div>
        </label>

        {/* Camera Button */}
        <button className="w-full max-w-xs mt-3 bg-white border-2 border-gray-900 text-gray-900 py-4 rounded-2xl font-medium hover:bg-gray-50 transition-colors flex items-center justify-center gap-2">
          <Camera className="w-5 h-5" />
          사진 촬영
        </button>
      </div>

      {/* Bottom Actions */}
      <div className="px-6 pb-8">
        {isEditMode ? (
          // Edit Mode - Save button
          <button
            onClick={handleComplete}
            disabled={isGenerating || !uploadedFile}
            className="w-full bg-[#54738C] text-white py-4 rounded-2xl font-bold text-lg hover:bg-[#2281B9] transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed"
          >
            {isGenerating ? "저장 중..." : "저장"}
          </button>
        ) : (
          // Onboarding Mode - Get Started button and Skip
          <>
            <button
              onClick={handleComplete}
              disabled={isGenerating}
              className="w-full bg-[#54738C] text-white py-4 rounded-2xl font-bold text-lg hover:bg-[#2281B9] transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed mb-4"
            >
              시작하기
            </button>

            {/* Skip Link */}
            <div className="text-center">
              <button
                onClick={handleSkip}
                className="text-sm text-gray-500 hover:text-gray-700 underline"
              >
                나중에 만들기
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}