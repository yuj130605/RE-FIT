import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { useSelector } from "react-redux";
import { Ruler, Weight } from "lucide-react";
import { updateUserProfileApi, deleteUserAvatarApi } from "@/api/user";
import { checkNicknameApi } from "@/api/auth";
import { getBodyTypesApi } from "@/api/metadata";
import type { Gender } from "@/types/domain/userTypes";
import type { StyleOrBodyTypeResponse } from "@/types/metadata";
import type { RootState } from "@/store";

export default function BodyInfo() {
  const navigate = useNavigate();
  const userId = useSelector((state: RootState) => state.auth.userId);

  const [height, setHeight] = useState("");
  const [weight, setWeight] = useState("");
  const [gender, setGender] = useState<Gender | "">("");
  const [bodyType, setBodyType] = useState("");
  const [bodyTypes, setBodyTypes] = useState<StyleOrBodyTypeResponse[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [heightError, setHeightError] = useState("");
  const [weightError, setWeightError] = useState("");
  const [toastMessage, setToastMessage] = useState("");

  const [nickname, setNickname] = useState("");
  const [nicknameChecked, setNicknameChecked] = useState(false);
  const [nicknameError, setNicknameError] = useState("");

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
    }
  }, [userId, navigate]);

  // 체형 목록 조회
  useEffect(() => {
    const fetchBodyTypes = async () => {
      try {
        const data = await getBodyTypesApi();
        setBodyTypes(data);
      } catch (error) {
        console.error("Failed to fetch body types", error);
      }
    };
    fetchBodyTypes();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) {
      setToastMessage("로그인 정보가 없습니다.");
      setTimeout(() => navigate("/login"), 1000);
      return;
    }

    if (!gender || !bodyType || !height || !weight) {
      setToastMessage("모든 필수 항목을 입력해주세요.");
      return;
    }

    // 추가 유효성 검사
    if (heightError || weightError || nicknameError) {
      return;
    }

    if (!nicknameChecked) {
      setToastMessage("닉네임 중복 확인을 해주세요.");
      return;
    }

    try {
      setIsLoading(true);
      const selectedBodyType = bodyTypes.find(t => t.name === bodyType);

      await updateUserProfileApi(userId, {
        gender: gender as Gender,
        height: parseFloat(height),
        weight: parseFloat(weight),
        bodyTypeId: selectedBodyType?.id || 1,
        nickname: nickname,
      });

      // 온보딩 1단계 완료 시 선택한 성별/체형에 맞는 기본 아바타로 설정
      await deleteUserAvatarApi(userId);

      navigate("/onboarding/style-preference");
    } catch (error: any) {
      console.error("Failed to update body info", error);
      setToastMessage(error.response?.data?.message || "저장 중 오류가 발생했습니다. 다시 시도해주세요.");
    } finally {
      setIsLoading(false);
    }
  };

  // 다음 버튼 활성화 조건
  const isFormValid = () => {
    // 모든 필수 필드가 입력되어야 함
    if (!height || !weight || !gender || !bodyType) {
      return false;
    }

    // 에러가 없어야 함
    if (heightError || weightError || nicknameError) {
      return false;
    }

    if (!nickname || !nicknameChecked) {
      return false;
    }

    // 값이 유효한지 확인
    const heightNum = parseFloat(height);
    const weightNum = parseFloat(weight);

    if (isNaN(heightNum) || isNaN(weightNum)) {
      return false;
    }

    if (heightNum < 100 || heightNum > 300) {
      return false;
    }

    if (weightNum < 30 || weightNum > 300) {
      return false;
    }

    return true;
  };

  return (
    <div className="min-h-screen bg-white max-w-md mx-auto flex flex-col">
      <div className="flex-1 px-6 py-8">
        {/* Progress */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-1/3 h-2 bg-[#54738C] rounded-full"></div>
            <div className="w-1/3 h-2 bg-gray-200 rounded-full"></div>
            <div className="w-1/3 h-2 bg-gray-200 rounded-full"></div>
          </div>
          <p className="text-sm text-gray-500">1/3 단계</p>
        </div>

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            체형 정보 입력
          </h1>
          <p className="text-gray-500">
            정확한 추천을 위해 체형 정보를 입력해주세요
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Nickname */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              닉네임 <span className="text-red-500">*</span>
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <input
                  type="text"
                  value={nickname}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val.length > 10) return;
                    setNickname(val);
                    setNicknameChecked(false);
                    setNicknameError("");
                  }}
                  placeholder="10자 이내 입력"
                  className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#54738C] ${nicknameError ? "border-red-500" : "border-gray-300"}`}
                  required
                />
                <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-xs text-gray-400">
                  {nickname.length}/10
                </span>
              </div>
              <button
                type="button"
                onClick={async () => {
                  if (!nickname) {
                    setNicknameError("닉네임을 입력해주세요");
                    return;
                  }
                  if (nickname.length > 10) {
                    setNicknameError("10자 이내로 입력해주세요");
                    return;
                  }
                  try {
                    const response = await checkNicknameApi(nickname);
                    if (response.available) {
                      setNicknameChecked(true);
                      setNicknameError("");
                      setToastMessage("사용 가능한 닉네임입니다.");
                    } else {
                      setNicknameChecked(false);
                      setNicknameError("이미 사용 중인 닉네임입니다.");
                    }
                  } catch (err) {
                    setNicknameError("중복 확인 중 오류가 발생했습니다.");
                  }
                }}
                disabled={nicknameChecked || !nickname}
                className={`px-4 py-3 rounded-xl font-medium transition-colors whitespace-nowrap ${nicknameChecked
                  ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                  : "bg-[#54738C] text-white hover:bg-[#54738C]/90"
                  }`}
              >
                중복확인
              </button>
            </div>
            {nicknameError && <p className="text-red-500 text-sm mt-1">{nicknameError}</p>}
            {nicknameChecked && !nicknameError && <p className="text-green-600 text-sm mt-1">사용 가능한 닉네임입니다</p>}
          </div>
          {/* Height */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              키 (cm) <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Ruler className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                value={height}
                onChange={(e) => {
                  let value = e.target.value;

                  // 맨 앞 0 제거
                  value = value.replace(/^0+/, '');

                  // 숫자와 소수점만 허용
                  value = value.replace(/[^0-9.]/g, '');

                  // 소수점 한 자리까지만
                  const parts = value.split('.');
                  if (parts.length > 2) {
                    value = parts[0] + '.' + parts.slice(1).join('');
                  }
                  if (parts[1] && parts[1].length > 1) {
                    value = parts[0] + '.' + parts[1].substring(0, 1);
                  }

                  setHeight(value);

                  // 검증
                  if (value) {
                    const numValue = parseFloat(value);
                    if (isNaN(numValue)) {
                      setHeightError("숫자만 입력해주세요");
                    } else if (numValue < 100 || numValue > 300) {
                      setHeightError("100~300cm 사이의 값을 입력해주세요");
                    } else {
                      setHeightError("");
                    }
                  } else {
                    setHeightError("키를 입력해주세요");
                  }
                }}
                placeholder="예: 170"
                className={`w-full pl-10 pr-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#54738C] ${heightError ? "border-red-500" : "border-gray-300"
                  }`}
                required
              />
            </div>
            {heightError && <p className="text-red-500 text-sm mt-1">{heightError}</p>}
          </div>

          {/* Weight */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              몸무게 (kg) <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Weight className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                value={weight}
                onChange={(e) => {
                  let value = e.target.value;

                  // 맨 앞 0 제거
                  value = value.replace(/^0+/, '');

                  // 숫자와 소수점만 허용
                  value = value.replace(/[^0-9.]/g, '');

                  // 소수점 한 자리까지만
                  const parts = value.split('.');
                  if (parts.length > 2) {
                    value = parts[0] + '.' + parts.slice(1).join('');
                  }
                  if (parts[1] && parts[1].length > 1) {
                    value = parts[0] + '.' + parts[1].substring(0, 1);
                  }

                  setWeight(value);

                  // 검증
                  if (value) {
                    const numValue = parseFloat(value);
                    if (isNaN(numValue)) {
                      setWeightError("숫자만 입력해주세요");
                    } else if (numValue < 30 || numValue > 300) {
                      setWeightError("30~300kg 사이의 값을 입력해주세요");
                    } else {
                      setWeightError("");
                    }
                  } else {
                    setWeightError("몸무게를 입력해주세요");
                  }
                }}
                placeholder="예: 65"
                className={`w-full pl-10 pr-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#54738C] ${weightError ? "border-red-500" : "border-gray-300"
                  }`}
                required
              />
            </div>
            {weightError && <p className="text-red-500 text-sm mt-1">{weightError}</p>}
          </div>

          {/* Gender */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              성별 <span className="text-red-500">*</span>
            </label>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setGender("M")}
                className={`flex-1 py-3 rounded-full border-2 font-medium transition-colors ${gender === "M"
                  ? "border-[#54738C] bg-[#54738C]/10 text-[#54738C]"
                  : "border-gray-300 text-gray-700"
                  }`}
              >
                남성
              </button>
              <button
                type="button"
                onClick={() => setGender("F")}
                className={`flex-1 py-3 rounded-full border-2 font-medium transition-colors ${gender === "F"
                  ? "border-[#54738C] bg-[#54738C]/10 text-[#54738C]"
                  : "border-gray-300 text-gray-700"
                  }`}
              >
                여성
              </button>
            </div>
          </div>

          {/* Body Type */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              체형 <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-2 gap-3">
              {bodyTypes.map((type) => (
                <button
                  key={type.id}
                  type="button"
                  onClick={() => setBodyType(type.name)}
                  className={`py-3 rounded-full border-2 font-medium transition-colors ${bodyType === type.name
                    ? "border-[#54738C] bg-[#54738C]/10 text-[#54738C]"
                    : "border-gray-300 text-gray-700"
                    }`}
                >
                  {type.name}
                </button>
              ))}
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading || !isFormValid()}
            className="w-full bg-[#54738C] text-white py-3 rounded-full font-medium hover:bg-[#2281B9] transition-colors mt-8 disabled:bg-gray-300 disabled:cursor-not-allowed"
          >
            {isLoading ? "저장 중..." : "다음"}
          </button>
        </form>
      </div>
      {/* Toast Notification */}
      {
        toastMessage && (
          <div className="fixed bottom-24 left-1/2 transform -translate-x-1/2 px-6 py-3 bg-gray-800/90 text-white rounded-full text-sm font-medium shadow-lg z-50 animate-fade-in-up transition-opacity duration-300">
            {toastMessage}
          </div>
        )
      }
    </div>
  );
}