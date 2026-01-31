import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { useDispatch, useSelector } from "react-redux";
import { Check } from "lucide-react";
import { getStylesApi } from "@/api/metadata";
import { saveUserPreferenceStylesApi } from "@/api/user";
import { updateOnboarded } from "@/features/auth/authSlice";
import type { RootState } from "@/store";

const FALLBACK_STYLES = [ 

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

export default function StylePreference() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const userId = useSelector((state: RootState) => state.auth.userId);
  const [selectedStyles, setSelectedStyles] = useState<number[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [styles, setStyles] = useState<{ id: number; name: string }[]>(FALLBACK_STYLES);

  const toggleStyle = (styleId: number) => {
    setSelectedStyles((prev) =>
      prev.includes(styleId)
        ? prev.filter((id) => id !== styleId)
        : [...prev, styleId]
    );
  };

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const data = await getStylesApi();
        if (!mounted) return;
        if (Array.isArray(data) && data.length > 0) {
          setStyles(data.map((s: { id: number; name: string }) => ({ id: s.id, name: s.name })));
        }
      } catch (e) {
        // keep fallback styles on error
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const handleComplete = async () => {
    if (selectedStyles.length === 0) {
      alert("최소 1개 이상의 스타일을 선택해주세요.");
      return;
    }

    if (!userId) {
        alert("로그인 정보가 없습니다.");
        navigate("/login");
        return;
    }

    try {
        setIsLoading(true);

        try {
            await saveUserPreferenceStylesApi(userId, { styleIds: selectedStyles });
        } catch (apiError) {
            // API 미연결 시 조용히 진행
        }

        // 온보딩 완료 상태를 로컬 상태에 반영 (새로고침 시 재진입 방지)
        try {
          dispatch(updateOnboarded());
        } catch (e) {
          // dispatch 실패해도 네비게이션은 계속함
        }

        navigate("/onboarding/create-avatar");
    } catch (error) {
      alert("저장 중 오류가 발생했습니다. 다시 시도해주세요.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSkip = () => {
    navigate("/onboarding/create-avatar");
  };

  return (
    <div className="min-h-screen bg-white max-w-md mx-auto flex flex-col">
      <div className="flex-1 px-6 py-8">
        {/* Progress */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-1/3 h-2 bg-[#54738C] rounded-full"></div>
            <div className="w-1/3 h-2 bg-[#54738C] rounded-full"></div>
            <div className="w-1/3 h-2 bg-gray-200 rounded-full"></div>
          </div>
          <p className="text-sm text-gray-500">2/3 단계</p>
        </div>

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            선호 스타일 선택
          </h1>
          <p className="text-gray-500">
            좋아하는 스타일을 모두 선택해주세요 (복수 선택 가능)
          </p>
        </div>

        {/* Selected Count */}
        <div className="mb-6">
          <div className="inline-block bg-[#54738C]/10 text-[#54738C] px-4 py-2 rounded-full text-sm font-medium">
            {selectedStyles.length}개 선택됨
          </div>
        </div>

        {/* Style Grid */}
        <div className="grid grid-cols-3 gap-3 mb-8">
          {styles.map((style) => {
            const isSelected = selectedStyles.includes(style.id);
            return (
              <button
                key={style.id}
                onClick={() => toggleStyle(style.id)}
                className={`relative py-4 rounded-xl border-2 font-medium transition-all ${
                  isSelected
                    ? "border-[#54738C] bg-[#54738C]/10 text-[#54738C]"
                    : "border-gray-300 text-gray-700 hover:border-gray-400"
                }`}
              >
                {style.name}
                {isSelected && (
                  <div className="absolute -top-2 -right-2 w-6 h-6 bg-[#54738C] rounded-full flex items-center justify-center">
                    <Check className="w-4 h-4 text-white" />
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Buttons */}
        <div className="space-y-3">
          <button
            onClick={handleComplete}
            disabled={isLoading}
            className="w-full bg-[#54738C] text-white py-3 rounded-xl font-medium hover:bg-[#2281B9] transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed"
          >
            {isLoading ? "저장 중..." : "다음"}
          </button>
          <button
            onClick={handleSkip}
            disabled={isLoading}
            className="w-full bg-white border border-gray-300 text-gray-700 py-3 rounded-xl font-medium hover:bg-gray-50 transition-colors disabled:bg-gray-100 disabled:cursor-not-allowed"
          >
            건너뛰기
          </button>
        </div>
      </div>
    </div>
  );
}