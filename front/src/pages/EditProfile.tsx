import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { useSelector } from "react-redux";
import { Check, MessageCircle, User, X } from "lucide-react";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import {
  getUserProfileApi,
  updateUserProfileApi,
  saveUserPreferenceStylesApi,
  getUserPreferenceStylesApi,
  updateUserAvatarApi,
  deleteUserAvatarApi,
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
  const [toastMessage, setToastMessage] = useState("");

  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => {
        setToastMessage("");
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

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
        setAvatarUrl(profile.avatarUrl ? `${profile.avatarUrl}?t=${Date.now()}` : "");
        setInitialStyles(prefRes.styleIds || []);
        setSelectedStyles(prefRes.styleIds || []);
        setNicknameChecked(true);

      } catch (error) {
        console.error("Failed to fetch profile info", error);
        setToastMessage("정보를 불러오는데 실패했습니다.");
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

    if (trimmedNickname.length > 10) {
      setNicknameError("닉네임은 10자 이내여야 합니다");
      return;
    }

    if (!height || !weight || !gender || !bodyTypeId) {
      setToastMessage("모든 필수 항목을 입력해주세요");
      return;
    }

    const heightVal = parseFloat(height);
    const weightVal = parseFloat(weight);

    if (heightVal < 100 || heightVal > 300) {
      setToastMessage("키는 100cm 이상 300cm 이하여야 합니다.");
      return;
    }

    if (weightVal < 30 || weightVal > 300) {
      setToastMessage("몸무게는 30kg 이상 300kg 이하여야 합니다.");
      return;
    }

    setIsLoading(true);
    try {
      const updateData: UpdateProfileRequest = {
        nickname: trimmedNickname,
        height: heightVal,
        weight: weightVal,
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

      setToastMessage("프로필이 수정되었습니다.");
      navigate(-1);
    } catch (error) {
      console.error("Profile update failed", error);
      setToastMessage("수정 실패");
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

    if (trimmed.length > 10) {
      setNicknameError("닉네임은 10자 이내여야 합니다");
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
        setToastMessage("사용 가능한 닉네임입니다.");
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

  const handleAvatarDelete = async () => {
    if (!userId || !avatarUrl) return;

    if (!confirm("아바타를 정말 삭제하시겠습니까?")) return;

    try {
      await deleteUserAvatarApi(userId);
      setAvatarUrl("");
      setToastMessage("아바타가 삭제되었습니다.");
    } catch (error) {
      console.error("Failed to delete avatar", error);
      setToastMessage("아바타 삭제 실패");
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
        setToastMessage("아바타 생성 요청이 접수되었습니다. 완성이 되면 반영됩니다.");
      } catch (apiError) {
        console.error("Avatar upload failed", apiError);
        setToastMessage("업로드 실패");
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

        onSave={handleSave}
        isLoading={isLoading}
      />

      <div className="pt-[60px] px-6 py-6">
        {/* Main Info Section (Avatar + Inputs) */}
        <div className="mb-10">
          <div className="flex gap-6 pt-[20px]">
            {/* Left: Avatar Column */}
            <div className="relative flex-shrink-0">
              <div
                className="block w-36 aspect-[2/5.6] bg-[#F4F7F8] rounded-2xl flex items-center justify-center overflow-hidden relative border border-gray-100 shadow-sm"
              >
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt="Avatar"
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-2">
                    <User className="w-10 h-10 text-[#54738C] opacity-50" />
                    <span className="text-[#54738C] text-[10px] font-medium">아바타</span>
                  </div>
                )}
                {avatarUrl && !isUploadingAvatar && (
                  <button
                    onClick={handleAvatarDelete}
                    className="absolute top-2 right-2 p-1 bg-white/80 rounded-full hover:bg-white text-gray-500 hover:text-red-500 transition-colors z-10"
                    type="button"
                  >
                    <X size={14} />
                  </button>
                )}
                {isUploadingAvatar && (
                  <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white" />
                  </div>
                )}
              </div>
            </div>

            {/* Right: Personal Info Column */}
            <div className="flex-1 min-w-0 flex flex-col gap-5 pt-1">
              {/* Nickname */}
              <div>
                <label className="block text-xs font-bold text-gray-500 mb-2 ml-1">
                  닉네임
                </label>
                <div className="flex flex-col gap-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={nickname}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val.length > 10) return;
                        setNickname(val);
                        setNicknameError("");
                        setNicknameChecked(val.trim() === initialNickname);
                      }}
                      placeholder="닉네임 (10자 이내)"
                      maxLength={10}
                      className={`flex-1 min-w-0 px-3 py-2.5 bg-gray-50 border rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-[#54738C] transition-all ${nicknameError ? "border-red-500" : "border-transparent"}`}
                    />
                    <Button
                      type="button"
                      onClick={handleCheckNickname}
                      variant="primary"
                      size="xs"
                      isLoading={isCheckingNickname}
                      disabled={nickname.trim() === initialNickname}
                      className="px-3"
                    >
                      중복확인
                    </Button>
                  </div>
                  {nicknameError && <p className="text-red-500 text-[10px] ml-1">{nicknameError}</p>}
                </div>
              </div>

              {/* Gender */}
              <div>
                <label className="block text-xs font-bold text-gray-500 mb-2 ml-1">
                  성별
                </label>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    onClick={() => setGender("M")}
                    variant={gender === "M" ? "primary" : "secondary"}
                    size="sm"
                    className="flex-1 rounded-2xl"
                  >
                    남성
                  </Button>
                  <Button
                    type="button"
                    onClick={() => setGender("F")}
                    variant={gender === "F" ? "primary" : "secondary"}
                    size="sm"
                    className="flex-1 rounded-2xl"
                  >
                    여성
                  </Button>
                </div>
              </div>

              {/* Height & Weight */}
              <div className="grid grid-cols-1 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-2 ml-1">
                    키 (cm)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={height}
                    onChange={(e) => setHeight(e.target.value)}
                    placeholder="175.0"
                    className="w-full px-4 py-2.5 bg-gray-50 border border-transparent rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-[#54738C] transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-2 ml-1">
                    몸무게 (kg)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={weight}
                    onChange={(e) => setWeight(e.target.value)}
                    placeholder="72.0"
                    className="w-full px-4 py-2.5 bg-gray-50 border border-transparent rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-[#54738C] transition-all"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Remaining info sections */}
        <div className="space-y-8">
          {/* Body Type */}
          <div>
            <h3 className="text-base font-bold text-gray-900 mb-4 px-1">체형 선택</h3>
            <div className="grid grid-cols-3 gap-2">
              {bodyTypesList.map((type) => (
                <Button
                  key={type.id}
                  type="button"
                  onClick={() => setBodyTypeId(type.id)}
                  variant={bodyTypeId === type.id ? "primary" : "secondary"}
                  size="md"
                  className="rounded-2xl"
                >
                  {type.name}
                </Button>
              ))}
            </div>
          </div>

          {/* Style Preference */}
          <div className="mb-6">
            <h3 className="text-base font-bold text-gray-900 mb-4 px-1">선호 스타일</h3>
            <div className="mb-3 px-1">
              <div className="inline-block bg-[#54738C]/10 text-[#54738C] px-3 py-1.5 rounded-full text-xs font-bold">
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
                    className="relative py-3 rounded-2xl"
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
      </div>
      <BottomNav currentPage="mypage" />

      {/* Toast Notification */}
      {
        toastMessage && (
          <div className="fixed bottom-24 left-1/2 transform -translate-x-1/2 px-6 py-3 bg-gray-800/90 text-white rounded-full text-sm font-medium shadow-lg z-50 animate-fade-in-up transition-opacity duration-300">
            {toastMessage}
          </div>
        )
      }

      <style>{`
        @keyframes slide-up { from { transform: translateY(100%); } to { transform: translateY(0); } }
        .animate-slide-up { animation: slide-up 0.3s ease-out; }
      `}</style>
    </div>
  );
}