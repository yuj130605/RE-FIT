import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { useSelector } from "react-redux";
import { Camera, Check, MessageCircle } from "lucide-react";
import Header from "@/components/Header";
import { 
  getUserProfileApi, 
  updateUserProfileApi, 
  saveUserPreferenceStylesApi, 
  getUserPreferenceStylesApi, 
  updateUserAvatarApi 
} from "@/api/user";
import { getBodyTypesApi, getStylesApi } from "@/api/metadata";
import type { UpdateProfileRequest } from "@/types/user";
import type { StyleOrBodyTypeResponse } from "@/types/metadata";
import type { RootState } from "@/store";

export default function EditProfile() {
  const navigate = useNavigate();
  const userId = useSelector((state: RootState) => state.auth.userId);
  
  const [nickname, setNickname] = useState("");
  const [height, setHeight] = useState("");
  const [weight, setWeight] = useState("");
  const [gender, setGender] = useState<string>("");
  const [bodyTypeId, setBodyTypeId] = useState<number>(0);
  const [avatarUrl, setAvatarUrl] = useState("");
  const [selectedStyles, setSelectedStyles] = useState<number[]>([]);
  
  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingInfo, setIsFetchingInfo] = useState(true);
  const [nicknameError, setNicknameError] = useState("");
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  const [bodyTypesList, setBodyTypesList] = useState<StyleOrBodyTypeResponse[]>([]);
  const [stylesList, setStylesList] = useState<StyleOrBodyTypeResponse[]>([]);

  useEffect(() => {
    if (!userId) {
      navigate("/login");
      return;
    }

    const fetchData = async () => {
      try {
        setIsFetchingInfo(true);
        // Metadata first to ensure we have lists
        const [bodyTypesRes, stylesRes] = await Promise.all([
          getBodyTypesApi(),
          getStylesApi()
        ]);
        setBodyTypesList(bodyTypesRes);
        setStylesList(stylesRes);

        // Then Profile and Preferences
        const [profile, prefRes] = await Promise.all([
          getUserProfileApi(userId),
          getUserPreferenceStylesApi(userId)
        ]);

        setNickname(profile.nickname);
        setHeight(profile.height?.toString() || "");
        setWeight(profile.weight?.toString() || "");
        setGender(profile.gender || "");
        setBodyTypeId(profile.bodyTypeId || 0);
        setAvatarUrl(profile.avatarUrl || "");
        setSelectedStyles(prefRes.styleIds || []);

      } catch (error) {
        console.error("Failed to fetch profile info", error);
        alert("정보를 불러오는데 실패했습니다.");
      } finally {
        setIsFetchingInfo(false);
      }
    };

    fetchData();
  }, [userId, navigate]);

  const handleSave = async () => {
    if (!userId) return;

    const trimmedNickname = nickname.trim();
    if (!trimmedNickname) {
      setNicknameError("닉네임을 입력해주세요");
      return;
    }

    if (trimmedNickname !== nickname) {
      setNicknameError("닉네임에 공백을 사용할 수 없습니다");
      return;
    }

    if (!height || !weight || !gender || !bodyTypeId) {
      alert("모든 필수 항목을 입력해주세요");
      return;
    }

    setIsLoading(true);
    try {
      const updateData: UpdateProfileRequest = {
        nickname: trimmedNickname,
        height: parseFloat(height),
        weight: parseFloat(weight),
        gender: gender,
        bodyTypeId: bodyTypeId
      };

      await updateUserProfileApi(userId, updateData);
      
      // Save styles if changed (optional: check if changed before saving)
      await saveUserPreferenceStylesApi(userId, { styleIds: selectedStyles });

      alert("프로필이 수정되었습니다.");
      navigate("/profile"); // Assuming /profile is MyPage
    } catch (error) {
        console.error("Profile update failed", error);
        alert("수정 실패");
    } finally {
      setIsLoading(false);
    }
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && userId) {
      setIsUploadingAvatar(true);
      try {
        // Optimistic preview
        const reader = new FileReader();
        reader.onloadend = () => {
          setAvatarUrl(reader.result as string);
        };
        reader.readAsDataURL(file);

        await updateUserAvatarApi(userId, file);
        alert("아바타 생성 요청이 접수되었습니다. 완성이 되면 반영됩니다.");
      } catch (apiError) {
        console.error("Avatar upload failed", apiError);
        alert("업로드 실패");
      } finally {
        setIsUploadingAvatar(false);
      }
    }
  };

  const toggleStyle = (styleId: number) => {
    setSelectedStyles((prev) =>
      prev.includes(styleId)
        ? prev.filter((id) => id !== styleId)
        : [...prev, styleId]
    );
  };

  if (isFetchingInfo) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#54738C]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white max-w-md mx-auto pb-20">
      <Header
        title="프로필 수정"
        showBackButton={true}
        onBack={() => navigate(-1)}
        onSave={handleSave}
        isLoading={isLoading}
      />

      <div className="pt-[60px] px-6 py-6">
        {/* Profile Picture Section */}
        <div className="mb-8">
          <div className="flex gap-4 pt-[20px]">
            <div className="relative flex-shrink-0">
               <input
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarChange}
                  className="hidden"
                  id="avatar-edit-upload"
                  disabled={isUploadingAvatar}
                />
              <label 
                htmlFor="avatar-edit-upload"
                className="block w-40 h-[344px] bg-[#54738C]/10 rounded-2xl flex items-center justify-center overflow-hidden relative cursor-pointer group"
              >
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt="Avatar"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-2">
                    <Camera className="w-10 h-10 text-[#54738C]" />
                    <span className="text-[#54738C] text-sm">아바타 등록</span>
                  </div>
                )}
                <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <Camera className="w-8 h-8 text-white" />
                </div>
                 {isUploadingAvatar && (
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white" />
                    </div>
                 )}
              </label>
            </div>

            <div className="flex-1 flex flex-col justify-between">
              <div>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    닉네임
                  </label>
                  <input
                    type="text"
                    value={nickname}
                    onChange={(e) => {
                      setNickname(e.target.value);
                      setNicknameError("");
                    }}
                    placeholder="닉네임을 입력하세요"
                    className={`w-full px-3 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#54738C] focus:border-transparent ${nicknameError ? "border-red-500" : "border-gray-300"}`}
                  />
                  {nicknameError && <p className="text-red-500 text-xs mt-1">{nicknameError}</p>}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Body Info */}
        <div className="space-y-4 mb-6">
          <h3 className="text-base font-semibold text-gray-900">신체 정보</h3>

          {/* Gender */}
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-2">
              성별 <span className="text-red-500">*</span>
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setGender("M")}
                className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-colors ${gender === "M" ? "bg-[#54738C] text-white" : "bg-[#F4F7F8] text-gray-700"}`}
              >
                남성
              </button>
              <button
                type="button"
                onClick={() => setGender("F")}
                className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-colors ${gender === "F" ? "bg-[#54738C] text-white" : "bg-[#F4F7F8] text-gray-700"}`}
              >
                여성
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
              {/* Height */}
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  키 (cm) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={height}
                  onChange={(e) => setHeight(e.target.value)}
                  placeholder="175.0"
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#54738C] focus:border-transparent"
                />
              </div>

              {/* Weight */}
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  몸무게 (kg) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  placeholder="72.0"
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#54738C] focus:border-transparent"
                />
              </div>
          </div>

          {/* Body Type */}
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-2">
              체형 <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-3 gap-2">
              {bodyTypesList.map((type) => (
                <button
                  key={type.id}
                  type="button"
                  onClick={() => setBodyTypeId(type.id)}
                  className={`py-2.5 rounded-xl text-sm font-medium transition-colors ${bodyTypeId === type.id ? "bg-[#54738C] text-white" : "bg-[#F4F7F8] text-gray-700"}`}
                >
                  {type.name}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Style Preference */}
        <div className="mb-6">
          <h3 className="text-base font-semibold text-gray-900 mb-3">선호 스타일</h3>
          <div className="mb-3">
            <div className="inline-block bg-[#54738C]/10 text-[#54738C] px-3 py-1.5 rounded-full text-sm font-medium">
              {selectedStyles.length}개 선택됨
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {stylesList.map((style) => {
              const isSelected = selectedStyles.includes(style.id);
              return (
                <button
                  key={style.id}
                  type="button"
                  onClick={() => toggleStyle(style.id)}
                  className={`relative py-3 rounded-xl text-sm font-medium transition-all ${isSelected
                    ? "bg-[#54738C] text-white"
                    : "bg-[#F4F7F8] text-gray-700 hover:bg-[#54738C]/10"
                    }`}
                >
                  {style.name}
                  {isSelected && (
                    <div className="absolute top-1 right-1">
                      <Check className="w-4 h-4" />
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <button
        onClick={() => navigate("/chat")}
        className="fixed bottom-6 right-6 w-14 h-14 bg-[#2281B9] rounded-full shadow-lg flex items-center justify-center hover:bg-[#2281B9]/90 transition-colors z-50"
      >
        <MessageCircle className="w-6 h-6 text-white" />
      </button>

      <style>{`
        @keyframes slide-up { from { transform: translateY(100%); } to { transform: translateY(0); } }
        .animate-slide-up { animation: slide-up 0.3s ease-out; }
      `}</style>
    </div>
  );
}