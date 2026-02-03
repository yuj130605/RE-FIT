import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router";
import { useDispatch } from "react-redux";
import { loginSuccess } from "@/features/auth/authSlice";
import { getUserProfileApi } from "@/api/user";

export default function OAuthCallback() {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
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
    const processLogin = async () => {
      // URL 해시에서 파라미터 추출
      const hash = location.hash.substring(1);
      const params = new URLSearchParams(hash);

      const accessToken = params.get("accessToken");
      const userIdParam = params.get("userId");
      const needsOnboardingParam = params.get("needsOnboarding");

      if (accessToken && userIdParam) {
        try {
          const userId = Number(userIdParam);
          const needsOnboarding = needsOnboardingParam === "true";

          // 1. 토큰 저장
          localStorage.setItem("accessToken", accessToken);

          // 2. 유저 프로필 조회 (닉네임 가져오기)
          const profileRes = await getUserProfileApi(userId);

          // 3. Redux 상태 업데이트
          dispatch(
            loginSuccess({
              userId,
              nickname: profileRes.nickname,
              accessToken,
              isOnboarded: !needsOnboarding,
            })
          );

          // 4. 페이지 이동
          if (needsOnboarding) {
            navigate("/onboarding/body-info");
          } else {
            // 토큰 반영을 위해 홈 화면은 새로고침 이동
            window.location.href = "/home";
          }

        } catch (error) {
          console.error("Login failed:", error);
          setToastMessage("로그인 처리 중 오류가 발생했습니다.");
          setTimeout(() => navigate("/login"), 1000);
        }
      } else {
        setToastMessage("잘못된 접근입니다.");
        setTimeout(() => navigate("/login"), 1000);
      }
    };

    if (!toastMessage) { // 중복 실행 방지
      processLogin();
    }
  }, [location, dispatch, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-white">
      <div className="flex flex-col items-center gap-4">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#54738C]" />
        <p className="text-gray-500">로그인 처리 중...</p>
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
