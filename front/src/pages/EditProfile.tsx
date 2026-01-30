import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { Camera, Check, MessageCircle, X } from "lucide-react";
import Header from "@/components/Header";
import { getUserProfileApi, updateUserProfileApi, savePreferenceStylesApi, getPreferenceStylesApi, updateUserAvatarApi } from "@/api/userApi";
import type { UserProfile, Gender } from "@/types/userTypes";

const bodyTypes = [
  { value: "1", label: "슬림", bodyTypeId: 1 },
  { value: "2", label: "보통", bodyTypeId: 2 },
  { value: "3", label: "탄탄함", bodyTypeId: 3 },
  { value: "4", label: "근육질", bodyTypeId: 4 },
  { value: "5", label: "통통함", bodyTypeId: 5 },
];

const styles = [
  { id: 1, name: "캐주얼" },
  { id: 2, name: "스트릿" },
  { id: 3, name: "미니멀" },
  { id: 4, name: "걸리시" },
  { id: 5, name: "스포티" },
  { id: 6, name: "로맨틱" },
  { id: 7, name: "클래식" },
  { id: 8, name: "시크" },
  { id: 9, name: "워크웨어" },
  { id: 10, name: "시티보이" },
  { id: 11, name: "고프코어" },
  { id: 12, name: "레트로" },
  { id: 13, name: "프레피" },
  { id: 14, name: "리조트" },
  { id: 15, name: "에스닉" },
];

export default function EditProfile() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [nickname, setNickname] = useState("");
  const [height, setHeight] = useState("");
  const [weight, setWeight] = useState("");
  const [gender, setGender] = useState<Gender | "">("");
  const [bodyTypeId, setBodyTypeId] = useState<number>(1);
  const [avatarUrl, setAvatarUrl] = useState("");
  const [selectedStyles, setSelectedStyles] = useState<number[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [nicknameError, setNicknameError] = useState("");
  const [isCheckingDuplicate, setIsCheckingDuplicate] = useState(false);
  const [showAvatarModal, setShowAvatarModal] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  const userId = 1; // Mock userId

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const userProfile = await getUserProfileApi(userId);
        setProfile(userProfile);
        setNickname(userProfile.nickname);
        setHeight(userProfile.height.toString());
        setWeight(userProfile.weight.toString());
        setGender(userProfile.gender);
        setBodyTypeId(userProfile.bodyTypeId);
        setAvatarUrl(userProfile.avatarUrl);

        // Fetch style preferences
        try {
          const stylePreferences = await getPreferenceStylesApi(userId);
          setSelectedStyles(stylePreferences.map(s => s.styleId));
        } catch (error) {
          // Mock data fallback
          setSelectedStyles([1, 2, 3]);
        }
      } catch (error) {
        // API 미연결 시 mock 데이터로 fallback
        const mockProfile: UserProfile = {
          userId: 1,
          email: "test@test.com",
          nickname: "패션러버",
          gender: "M",
          height: 175.5,
          weight: 72.0,
          bodyTypeId: 1,
          bodyTypeName: "표준 체형",
          avatarUrl: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&h=200&fit=crop",
          createdAt: "2024-01-01T12:00:00"
        };
        setProfile(mockProfile);
        setNickname(mockProfile.nickname);
        setHeight(mockProfile.height.toString());
        setWeight(mockProfile.weight.toString());
        setGender(mockProfile.gender);
        setBodyTypeId(mockProfile.bodyTypeId);
        setAvatarUrl(mockProfile.avatarUrl);
        setSelectedStyles([1, 2, 3]); // Mock selected styles
      }
    };

    fetchProfile();
  }, []);

  const handleSave = async () => {
    const trimmedNickname = nickname.trim();

    // 빈값 또는 공백만 있는 경우
    if (!trimmedNickname) {
      setNicknameError("닉네임을 입력해주세요");
      return;
    }

    // 공백 포함 여부 체크
    if (trimmedNickname !== nickname) {
      setNicknameError("닉네임에 공백을 사용할 수 없습니다");
      return;
    }

    // 필수 필드 검증
    if (!height || !weight || !gender) {
      alert("모든 필수 항목을 입력해주세요");
      return;
    }

    setIsLoading(true);
    try {
      // 중복 확인 (Mock)
      setIsCheckingDuplicate(true);
      await new Promise(resolve => setTimeout(resolve, 500)); // 중복 확인 시뮬레이션

      // Mock: 랜덤으로 중복 검사 (테스트용)
      const isDuplicate = false; // 실제로는 API 호출로 확인

      if (isDuplicate) {
        setNicknameError("이미 사용 중인 닉네임입니다");
        setIsCheckingDuplicate(false);
        setIsLoading(false);
        return;
      }

      setIsCheckingDuplicate(false);

      await updateUserProfileApi(userId, {
        nickname: trimmedNickname,
        height: parseFloat(height),
        weight: parseFloat(weight),
        gender: gender as Gender,
        bodyTypeId
      });

      // Save style preferences
      if (selectedStyles.length > 0) {
        try {
          await savePreferenceStylesApi(userId, selectedStyles);
        } catch (error) {
          // API 미연결 시 조용히 진행
        }
      }

      alert("프로필이 수정되었습니다.");
      navigate("/profile");
    } catch (error) {
      // API 미연결 시 로컬에서 처리
      alert("프로필이 수정되었습니다.");
      navigate("/profile");
    } finally {
      setIsLoading(false);
    }
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setIsUploadingAvatar(true);

      try {
        const result = await updateUserAvatarApi(userId, file);
        setAvatarUrl(result.avatarUrl);
        setShowAvatarModal(false);
      } catch (apiError) {
        // API 미연결 시 로컬 이미지로 미리보기
        const reader = new FileReader();
        reader.onloadend = () => {
          setAvatarUrl(reader.result as string);
          setShowAvatarModal(false);
        };
        reader.readAsDataURL(file);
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

  if (!profile) {
    return (
      <div className="min-h-screen bg-gray-50 max-w-md mx-auto flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#54738C]"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white max-w-md mx-auto pb-20">
      {/* Header */}
      <Header
        title="프로필 수정"
        showBackButton={true}
        onBack={() => navigate("/profile")}
        onSave={handleSave}
        isLoading={isLoading}
      />

      {/* Content */}
      <div className="pt-[60px] px-6 py-6">
        {/* Profile Picture Section */}
        <div className="mb-8">
          <div className="flex gap-4 pt-[20px] pr-[0px] pb-[0px] pl-[0px]">
            {/* Avatar - 왼쪽 큰 전신 사진 (선택 불가) */}
            <div className="relative flex-shrink-0">
              <div className="w-40 h-[344px] bg-[#54738C]/10 rounded-2xl flex items-center justify-center overflow-hidden relative">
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
              </div>
            </div>

            {/* Profile Info - 오른쪽 */}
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
                      setNicknameError(""); // 입력 시 에러 초기화
                    }}
                    placeholder="닉네임을 입력하세요"
                    className={`w-full px-3 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#54738C] focus:border-transparent ${nicknameError ? "border-red-500" : "border-gray-300"
                      }`}
                  />
                  {nicknameError && <p className="text-red-500 text-xs mt-1">{nicknameError}</p>}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Body Info - Editable */}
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
                className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-colors ${gender === "M" ? "bg-[#54738C] text-white" : "bg-[#F4F7F8] text-gray-700"
                  }`}
              >
                남성
              </button>
              <button
                type="button"
                onClick={() => setGender("F")}
                className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-colors ${gender === "F" ? "bg-[#54738C] text-white" : "bg-[#F4F7F8] text-gray-700"
                  }`}
              >
                여성
              </button>
            </div>
          </div>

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

          {/* Body Type */}
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-2">
              체형 <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-3 gap-2">
              {bodyTypes.map((type) => (
                <button
                  key={type.bodyTypeId}
                  type="button"
                  onClick={() => setBodyTypeId(type.bodyTypeId)}
                  className={`py-2.5 rounded-xl text-sm font-medium transition-colors ${bodyTypeId === type.bodyTypeId ? "bg-[#54738C] text-white" : "bg-[#F4F7F8] text-gray-700"
                    }`}
                >
                  {type.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Style Preference Button */}
        <div className="mb-6">
          <h3 className="text-base font-semibold text-gray-900 mb-3">선호 스타일</h3>

          {/* Selected Count */}
          <div className="mb-3">
            <div className="inline-block bg-[#54738C]/10 text-[#54738C] px-3 py-1.5 rounded-full text-sm font-medium">
              {selectedStyles.length}개 선택됨
            </div>
          </div>

          {/* Style Grid */}
          <div className="grid grid-cols-3 gap-2">
            {styles.map((style) => {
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

      {/* Avatar Change Modal */}
      {showAvatarModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end max-w-md mx-auto">
          <div className="bg-white w-full rounded-t-3xl p-6 animate-slide-up">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-900">아바타 변경</h2>
              <button
                onClick={() => setShowAvatarModal(false)}
                className="w-8 h-8 flex items-center justify-center hover:bg-gray-100 rounded-full transition-colors"
              >
                <X className="w-6 h-6 text-gray-500" />
              </button>
            </div>

            <div className="space-y-3">
              {/* Upload Photo */}
              <label className="block">
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleAvatarChange}
                  disabled={isUploadingAvatar}
                />
                <div className="w-full py-3.5 bg-[#54738C] text-white rounded-xl font-bold hover:bg-[#54738C]/90 transition-colors text-center cursor-pointer">
                  {isUploadingAvatar ? "업로드 중..." : "사진 업로드"}
                </div>
              </label>

              {/* Create Avatar */}
              <button
                onClick={() => {
                  setShowAvatarModal(false);
                  navigate("createAvatar");
                }}
                className="w-full py-3.5 bg-[#F4F7F8] text-gray-900 rounded-xl font-bold hover:bg-[#54738C]/10 transition-colors"
              >
                아바타 만들기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Chat Button */}
      <button
        onClick={() => navigate("messages")}
        className="fixed bottom-6 right-6 w-14 h-14 bg-[#2281B9] rounded-full shadow-lg flex items-center justify-center hover:bg-[#2281B9]/90 transition-colors z-50"
      >
        <MessageCircle className="w-6 h-6 text-white" />
      </button>

      <style>{`
        @keyframes slide-up {
          from {
            transform: translateY(100%);
          }
          to {
            transform: translateY(0);
          }
        }
        .animate-slide-up {
          animation: slide-up 0.3s ease-out;
        }
      `}</style>
    </div>
  );
}