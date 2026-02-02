import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { useSelector } from "react-redux";
import { Check, MessageCircle, User } from "lucide-react";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import {
  getUserProfileApi,
  updateUserProfileApi,
  saveUserPreferenceStylesApi,
  getUserPreferenceStylesApi,
  updateUserAvatarApi,
  deleteUserPreferenceStylesApi
} from "@/api/user";
import { checkNicknameApi } from "@/api/auth";
import { getBodyTypesApi, getStylesApi } from "@/api/metadata";
import { Button } from "@/components/button";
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
  const [initialStyles, setInitialStyles] = useState<number[]>([]);
  const [selectedStyles, setSelectedStyles] = useState<number[]>([]);

  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingInfo, setIsFetchingInfo] = useState(true);
  const [initialNickname, setInitialNickname] = useState("");
  const [nicknameChecked, setNicknameChecked] = useState(true);
  const [nicknameError, setNicknameError] = useState("");
  const [isCheckingNickname, setIsCheckingNickname] = useState(false);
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
        setInitialNickname(profile.nickname);
        setHeight(profile.height?.toString() || "");
        setWeight(profile.weight?.toString() || "");
        setGender(profile.gender || "");
        setBodyTypeId(profile.bodyTypeId || 0);
        setAvatarUrl(profile.avatarUrl || "");
        setInitialStyles(prefRes.styleIds || []);
        setSelectedStyles(prefRes.styleIds || []);
        setNicknameChecked(true);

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

    if (trimmedNickname !== initialNickname && !nicknameChecked) {
      setNicknameError("닉네임 중복 확인을 해주세요");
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

      // Sync styles: Added styles vs Deleted styles
      const addedStyles = selectedStyles.filter(id => !initialStyles.includes(id));
      const deletedStyles = initialStyles.filter(id => !selectedStyles.includes(id));

      const stylePromises = [];
      if (addedStyles.length > 0) {
        stylePromises.push(saveUserPreferenceStylesApi(userId, { styleIds: addedStyles }));
      }
      if (deletedStyles.length > 0) {
        stylePromises.push(deleteUserPreferenceStylesApi(userId, deletedStyles));
      }

      if (stylePromises.length > 0) {
        await Promise.all(stylePromises);
      }

      alert("프로필이 수정되었습니다.");
      navigate(-1);
    } catch (error) {
      console.error("Profile update failed", error);
      alert("수정 실패");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCheckNickname = async () => {
    const trimmed = nickname.trim();
    if (!trimmed) {
      setNicknameError("닉네임을 입력해주세요");
      return;
    }

    if (trimmed === initialNickname) {
      setNicknameChecked(true);
      return;
    }

    setIsCheckingNickname(true);
    try {
      const response = await checkNicknameApi(trimmed);
      if (response.available) {
        setNicknameChecked(true);
        setNicknameError("");
        alert("사용 가능한 닉네임입니다.");
      } else {
        setNicknameChecked(false);
        setNicknameError("이미 사용 중인 닉네임입니다.");
      }
    } catch (err) {
      console.error(err);
      setNicknameError("닉네임 확인 중 오류가 발생했습니다.");
    } finally {
      setIsCheckingNickname(false);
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
        {/* Profile Picture & Nickname Section (Side-by-Side) */}
        <div className="mb-8">
          <div className="flex gap-4 pt-[20px]">
            {/* Left: Avatar Column */}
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
                className="block w-32 aspect-[2/5.6] bg-[#54738C]/10 rounded-2xl flex items-center justify-center overflow-hidden relative cursor-pointer hover:ring-2 hover:ring-[#54738C] transition-all"
              >
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt="Avatar"
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-2">
                    <User className="w-8 h-8 text-[#54738C]" />
                    <span className="text-[#54738C] text-[10px]">아바타 없음</span>
                  </div>
                )}
                {isUploadingAvatar && (
                  <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white" />
                  </div>
                )}
              </label>
            </div>

            {/* Right: Nickname Section */}
            <div className="flex-1 min-w-0 flex flex-col justify-start pt-2">
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  닉네임
                </label>
                <div className="flex flex-col gap-2">
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={nickname}
                      onChange={(e) => {
                        const val = e.target.value;
                        setNickname(val);
                        setNicknameError("");
                        setNicknameChecked(val.trim() === initialNickname);
                      }}
                      placeholder="닉네임 입력"
                      className={`flex-1 min-w-0 px-3 py-2.5 border rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-[#54738C] focus:border-transparent ${nicknameError ? "border-red-500" : "border-gray-300"}`}
                    />
                    <Button
                      type="button"
                      onClick={handleCheckNickname}
                      variant="primary"
                      size="xs"
                      isLoading={isCheckingNickname}
                      disabled={nickname.trim() === initialNickname}
                    >
                      중복확인
                    </Button>
                  </div>
                  {nicknameError && <p className="text-red-500 text-[10px] mt-0.5 ml-1 leading-tight">{nicknameError}</p>}
                  {nicknameChecked && nickname.trim() !== initialNickname && (
                    <div className="flex items-center gap-1 mt-0.5 ml-1 text-[10px] text-green-600">
                      <Check className="w-3 h-3" />
                      <span>사용 가능</span>
                    </div>
                  )}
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
              <Button
                type="button"
                onClick={() => setGender("M")}
                variant={gender === "M" ? "primary" : "secondary"}
                className="flex-1"
              >
                남성
              </Button>
              <Button
                type="button"
                onClick={() => setGender("F")}
                variant={gender === "F" ? "primary" : "secondary"}
                className="flex-1"
              >
                여성
              </Button>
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
                className="w-full px-3 py-2.5 border border-gray-300 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-[#54738C] focus:border-transparent"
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
                className="w-full px-3 py-2.5 border border-gray-300 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-[#54738C] focus:border-transparent"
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
                <Button
                  key={type.id}
                  type="button"
                  onClick={() => setBodyTypeId(type.id)}
                  variant={bodyTypeId === type.id ? "primary" : "secondary"}
                >
                  {type.name}
                </Button>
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
                <Button
                  key={style.id}
                  type="button"
                  onClick={() => toggleStyle(style.id)}
                  variant={isSelected ? "primary" : "secondary"}
                  className="relative py-3"
                >
                  {style.name}
                  {isSelected && (
                    <div className="absolute top-1 right-1">
                      <Check className="w-4 h-4" />
                    </div>
                  )}
                </Button>
              );
            })}
          </div>
        </div>
      </div>

      <button
        onClick={() => navigate("/chat")}
        className="fixed bottom-24 right-6 w-14 h-14 bg-[#54738C] rounded-full shadow-lg flex items-center justify-center hover:bg-[#435c70] transition-colors z-50"
      >
        <MessageCircle className="w-6 h-6 text-white" />
      </button>

      <BottomNav currentPage="mypage" />

      <style>{`
        @keyframes slide-up { from { transform: translateY(100%); } to { transform: translateY(0); } }
        .animate-slide-up { animation: slide-up 0.3s ease-out; }
      `}</style>
    </div>
  );
}