import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router";
import { useSelector, useDispatch } from "react-redux";
import { Camera, ChevronLeft, Upload, Info } from "lucide-react";
import { updateUserAvatarApi, getUserProfileApi } from "@/api/user";
import { updateOnboarded } from "@/features/auth/authSlice";
import refitLogo from "@/assets/REFIT_logo.png";
import type { RootState } from "@/store";
import useImagePicker from "@/hooks/useImagePicker";
import useIsMobile from "@/hooks/useIsMobile";

export default function CreateAvatar() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const location = useLocation();
  const userId = useSelector((state: RootState) => state.auth.userId);
  const isEditMode = location.state?.isEditMode || false;
  const isMobile = useIsMobile();

  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null); // Track file
  const [isGenerating, setIsGenerating] = useState(false);
  const [realismLevel, setRealismLevel] = useState(3); // Default to mid-level
  const [toastMessage, setToastMessage] = useState("");
  const [bodyTypeName, setBodyTypeName] = useState("");

  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => {
        setToastMessage("");
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  const { renderInputs, selectCamera, selectGallery, isLoading: isImageLoading } = useImagePicker({
    onImageSelected: (file, previewUrl) => {
      setUploadedFile(file);
      setUploadedImage(previewUrl);

      // Simulate avatar generation UX
      setIsGenerating(true);
      setTimeout(() => {
        setIsGenerating(false);
      }, 1500);
    },
    onError: (error) => {
      console.error("Image picker error:", error);
      alert("이미지를 불러오는데 실패했습니다.");
    }
  });

  useEffect(() => {
    if (!userId) {
      navigate("/login");
      return;
    }

    // Fetch user profile to get body type
    getUserProfileApi(userId)
      .then((data) => {
        if (data.bodyTypeName) {
          setBodyTypeName(data.bodyTypeName);
        }
      })
      .catch((err) => console.error("Failed to fetch profile:", err));
  }, [userId, navigate]);

  const handleComplete = async () => {
    if (!userId) {
      setToastMessage("로그인 정보가 없습니다.");
      setTimeout(() => navigate("/login"), 1000);
      return;
    }

    try {
      setIsGenerating(true);

      if (uploadedFile instanceof File) {
        try {
          // Send both file and realismLevel to API
          const responseMessage = await updateUserAvatarApi(userId, uploadedFile, realismLevel);
          setToastMessage(responseMessage); // Show server response as toast
          await new Promise((resolve) => setTimeout(resolve, 2000));
        } catch (apiError: any) {
          console.error("API error, but proceeding for UX:", apiError);
          const errorMessage = apiError.response?.data || "업로드 중 오류가 발생했지만 진행합니다.";
          setToastMessage(errorMessage);
          await new Promise((resolve) => setTimeout(resolve, 2000));
        }
      }

      if (isEditMode) {
        navigate("/my-page");
      } else {
        try {
          const userProfile = await getUserProfileApi(userId);
          // 성별, 닉네임, 체형 정보 확인
          if (userProfile.nickname && userProfile.gender && userProfile.bodyTypeId) {
            dispatch(updateOnboarded());
          } else {
            console.warn("온보딩 필수 정보(닉네임/성별/체형) 누락으로 완료 상태 변경 없었음.");
          }
        } catch (checkErr) {
          console.error("프로필 확인 중 에러", checkErr);
        }
        navigate("/home");
      }

    } catch (error) {
      setToastMessage("아바타 업로드 중 오류가 발생했습니다. 다시 시도해주세요.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSkip = async () => {
    if (!isEditMode) {
      try {
        if (userId) {
          const userProfile = await getUserProfileApi(userId);
          if (userProfile.nickname && userProfile.gender && userProfile.bodyTypeId) {
            dispatch(updateOnboarded());
          }
        }
      } catch (e) {
        console.error("Skip 중 프로필 확인 실패", e);
      }
    }
    navigate("/home");
  };

  const handleBack = () => {
    navigate("/my-page");
  };

  const isLoading = isGenerating || isImageLoading;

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
      <div className={`text-center pb-2 px-6 ${isEditMode ? 'pt-20' : 'pt-4'}`}>
        <img src={refitLogo} alt="RE:FIT" className="h-10 mx-auto mb-3" />
        <h2 className="text-xl font-bold text-gray-900 mb-1">가상 아바타 생성</h2>
        <p className="text-sm text-gray-500">아바타는 가상 피팅에 활용됩니다</p>
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col items-center px-6 py-4">

        {/* Realism Level Selection */}
        <div className="w-full mb-12">
          <div className="flex items-center gap-2 mb-8">
            <Info size={16} className="text-[#54738C]" />
            <span className="text-sm font-semibold text-gray-700">사진과 얼마나 닮게 할까요?</span>
          </div>

          <div className="relative px-4">
            {/* Connecting Line */}
            <div className="absolute top-1/2 left-4 right-4 h-0.5 bg-gray-200 -z-10 -translate-y-1/2" />

            <div className="flex justify-between items-center">
              {[1, 2, 3].map((level) => (
                <button
                  key={level}
                  onClick={() => setRealismLevel(level)}
                  className="group relative flex flex-col items-center justify-center"
                >
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center border-4 transition-all duration-300 z-10 ${realismLevel === level
                    ? "bg-[#54738C] border-white shadow-lg scale-110"
                    : "bg-white border-gray-200 hover:border-[#54738C]/50"
                    }`}>
                    {realismLevel === level && (
                      <div className="w-4 h-4 bg-white rounded-full" />
                    )}
                  </div>
                  <span className={`absolute -bottom-7 text-xs font-semibold whitespace-nowrap transition-colors ${realismLevel === level ? "text-[#54738C]" : "text-gray-400"
                    }`}>
                    {level === 1 ? "조금" : level === 2 ? "보통" : "많이"}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Tip for face photo */}


        {/* Info Message */}
        {bodyTypeName && (
          <div className="mb-6 p-4 bg-gray-50 rounded-xl text-center w-full">
            <p className="text-sm text-gray-600">
              현재 선택된 <span className="font-bold text-[#54738C]">{bodyTypeName}</span> 정보로
              <br />
              아바타가 생성됩니다.
            </p>
          </div>
        )}

        {/* Avatar Display */}
        <div className="mb-8 relative w-full flex justify-center">
          <div className="w-64 h-80 bg-gradient-to-b from-gray-50 to-white rounded-3xl overflow-hidden shadow-lg flex items-center justify-center border border-gray-100">
            {isLoading ? (
              <div className="flex flex-col items-center p-4 text-center">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#54738C] mb-4"></div>
                <p className="text-xs text-gray-500 font-medium whitespace-pre-wrap">
                  {isImageLoading ? "이미지 처리 중..." : "사진 업로드 중..."}
                </p>
              </div>
            ) : uploadedImage ? (
              <img
                src={uploadedImage}
                alt="Avatar"
                className="w-full h-full object-cover object-top"
              />
            ) : (
              <div className="text-center text-gray-400">
                <Camera className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p className="text-xs font-medium text-gray-400">
                  얼굴이 잘 나온 사진을 올리면<br />
                  더 정확한 아바타가 생성됩니다
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="w-full space-y-3">
          {/* Gallery Button */}
          <button
            onClick={selectGallery}
            className={`w-full py-4 rounded-2xl font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${uploadedImage ? "bg-white border-2 border-gray-900 text-gray-900" : "bg-gray-900 text-white"
              }`}
          >
            <Upload className="w-5 h-5" />
            {uploadedImage ? "사진 다시 고르기" : "사진 업로드"}
          </button>

          {/* Camera Button - 모바일에서만 표시 */}
          {isMobile && (
            <button
              onClick={selectCamera}
              className="w-full bg-white border-2 border-gray-900 text-gray-900 py-4 rounded-2xl font-bold hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
            >
              <Camera className="w-5 h-5" />
              직접 촬영
            </button>
          )}
        </div>
      </div>

      {/* Bottom Footer */}
      <div className="px-6 pb-8 mt-auto">
        {isEditMode ? (
          <button
            onClick={handleComplete}
            disabled={isLoading || !uploadedFile}
            className="w-full bg-[#54738C] text-white py-4 rounded-2xl font-bold text-lg hover:bg-[#54738C]/90 transition-colors disabled:bg-gray-300"
          >
            {isLoading ? "저장 중..." : "저장"}
          </button>
        ) : (
          <>
            <button
              onClick={handleComplete}
              disabled={isLoading || !uploadedImage}
              className="w-full bg-[#54738C] text-white py-4 rounded-2xl font-bold text-lg hover:bg-[#54738C]/90 transition-colors disabled:bg-gray-300 mb-4"
            >
              완료하고 시작하기
            </button>
            <div className="text-center">
              <button
                onClick={handleSkip}
                className="text-sm text-gray-500 hover:text-gray-700 underline font-medium"
              >
                나중에 만들기
              </button>
            </div>
          </>
        )}
      </div>
      {/* Hidden Inputs */}
      {renderInputs()}

      {/* Toast Notification */}
      {
        toastMessage && (
          <div className="fixed bottom-24 left-1/2 transform -translate-x-1/2 px-6 py-3 bg-gray-800/90 text-white rounded-full text-sm font-medium shadow-lg z-[100] animate-fade-in-up transition-opacity duration-300 whitespace-nowrap">
            {toastMessage}
          </div>
        )
      }
    </div>
  );
}