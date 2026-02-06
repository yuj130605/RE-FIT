import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { Mail, Lock, Eye, EyeOff } from "lucide-react";

import refitLogo from "@/assets/REFIT_logo.png";
import googleLogo from "@/assets/google_logo.png";
import kakaoLogo from "@/assets/kakao_logo.png";

// Redux store에 “액션을 보내기(dispatch)” 위해 사용함
// const dispatch = useDispatch();;
// dispatch(어떤액션());
// 즉, Redux 상태를 바꾸라고 명령 내리는 도구
import { useDispatch, useSelector } from "react-redux";

//로그인 성공했을 때 auth 상태를 갱신하는 역할
import { loginSuccess } from "@/features/auth/authSlice"; // Redux action

// 백엔드 서버에 실제 로그인 요청을 보내는 함수
import { loginApi } from "@/api/auth"; // 로그인 API

//Redux store의 dispatch 타입
// dispatch에 타입 브레이크 달아주는 역할
import type { AppDispatch, RootState } from "@/store"; // Redux 타입

// React 컴포넌트 기본 구조
// export default function Xxx() {
//   hooks
//   handlers
//   return JSX
// }

export default function Login() {
  const navigate = useNavigate(); // 페이지 이동 훅
  const dispatch = useDispatch<AppDispatch>(); // Redux 디스패치 훅
  const { isAuthenticated, isOnboarded } = useSelector((state: RootState) => state.auth);

  useEffect(() => {
    if (isAuthenticated) {
      if (isOnboarded) {
        navigate("/home", { replace: true });
      } else {
        navigate("/onboarding/body-info", { replace: true });
      }
    }
  }, [isAuthenticated, isOnboarded, navigate]);

  // 컴포넌트 상태 훅
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => {
        setToastMessage("");
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  // 폼 제출 핸들러 
  const handleSubmit = async (e: React.FormEvent) => { // async : 비동기하겠다
    e.preventDefault(); // 폼 제출 시 페이지 새로고침, URL 변경을 막음

    // 이메일 유효성 검증
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setToastMessage("올바른 이메일 주소를 입력해주세요.");
      return;
    }

    try {
      // 1. 백엔드에 로그인 요청
      const response = await loginApi({ email, password, }); // await : 응답 올 때까지 기다리겠다
      const isOnboarded = !response.needsOnboarding;

      // 2. Redux 상태 갱신
      dispatch(
        loginSuccess({
          userId: response.userId,
          nickname: response.nickname,
          accessToken: response.accessToken,
          isOnboarded,
        }),
      );

      // 토큰 저장
      localStorage.setItem("accessToken", response.accessToken);

      navigate(isOnboarded ? "/home" : "/onboarding/body-info");
    } catch (err) {
      setToastMessage("이메일 또는 비밀번호가 올바르지 않습니다.");
    }
  };

  // 소셜 로그인 핸들러
  const handleSocialLogin = (provider: "kakao" | "google") => {
    let baseUrl = import.meta.env.VITE_API_BASE_URL;

    window.location.href = `${baseUrl}/oauth2/authorization/${provider}`;
  };

  return (
    <div className="min-h-screen bg-white max-w-md mx-auto flex flex-col">
      <div className="flex-1 flex flex-col justify-center px-6 py-12">
        {/* Logo */}
        <div className="text-center mb-12">
          <img src={refitLogo} alt="RE:FIT" className="h-12 mx-auto mb-4" />
          <p className="text-gray-500">나의 옷장, 새로운 가치</p>
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit} noValidate className="space-y-4 mb-6">
          {/* Email */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              이메일
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="refit@refit.com"
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#54738C]"
                maxLength={300}
                required
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              비밀번호
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="비밀번호를 입력하세요"
                className="w-full pl-10 pr-12 py-3 border border-gray-300 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#54738C]"
                maxLength={300}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 transform -translate-y-1/2"
              >
                {showPassword ? (
                  <EyeOff className="w-5 h-5 text-gray-400" />
                ) : (
                  <Eye className="w-5 h-5 text-gray-400" />
                )}
              </button>
            </div>
          </div>

          {/* Forgot Password */}
          <div className="text-right">
            <button
              type="button"
              onClick={() => navigate("/forgot-password")}
              className="text-sm text-[#54738C] hover:text-[#54738C]/80"
            >
              비밀번호를 잊으셨나요?
            </button>
          </div>

          {/* Login Button */}
          <button
            type="submit"
            className="w-full bg-[#54738C] text-white py-3 rounded-2xl font-medium hover:bg-[#54738C]/90 transition-colors"
          >
            로그인
          </button>
        </form>

        {/* Divider */}
        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-300"></div>
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="px-4 bg-white text-gray-500">또는</span>
          </div>
        </div>

        {/* Social Login */}
        <div className="space-y-3">
          <button
            onClick={() => handleSocialLogin("kakao")}
            className="w-full bg-#[FEE500] text-gray-900 py-3 rounded-2xl font-medium hover:bg-yellow-500 transition-colors flex items-center justify-center gap-2 bg-[rgb(254,229,0)]"
          >
            <img src={kakaoLogo} alt="Kakao" className="w-5 h-5" />
            카카오로 시작하기
          </button>

          <button
            onClick={() => handleSocialLogin("google")}
            className="w-full bg-white border border-gray-300 text-gray-900 py-3 rounded-2xl font-medium hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
          >
            <img src={googleLogo} alt="Google" className="w-5 h-5" />
            구글로 시작하기
          </button>
        </div>

        {/* Sign Up Link */}
        <div className="text-center mt-6">
          <span className="text-gray-600">아직 회원이 아니신가요? </span>
          <button
            onClick={() => navigate("/signup")}
            className="text-[#54738C] font-medium hover:text-[#54738C]/80"
          >
            회원가입
          </button>
        </div>

        {/* Home Button */}
        <div className="text-center mt-4">
          <button
            onClick={() => navigate("/home")}
            className="text-sm text-gray-400 hover:text-gray-600 underline"
          >
            홈으로
          </button>
        </div>


      </div>
      {/* Toast Notification */}
      {
        toastMessage && (
          <div className="fixed bottom-10 left-1/2 transform -translate-x-1/2 px-6 py-3 bg-gray-800/90 text-white rounded-full text-sm font-medium shadow-lg z-50 animate-fade-in-up transition-opacity duration-300">
            {toastMessage}
          </div>
        )
      }
    </div>
  );
}