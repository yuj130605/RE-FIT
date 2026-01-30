import { useState } from "react";
import { useNavigate } from "react-router";
import { Mail, Lock, Eye, EyeOff } from "lucide-react";
import refitLogo from "@/assets/REFIT_logo.png";
import googleLogo from "@/assets/google_logo.png";
import kakaoLogo from "@/assets/kakao_logo.png";

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // TODO: API 연동
    navigate("/onboarding/body-info");
  };

  const handleSocialLogin = (provider: string) => {
    // TODO: OAuth 연동
    console.log(`${provider} 로그인`);
    navigate("/onboarding/body-info");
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
        <form onSubmit={handleSubmit} className="space-y-4 mb-6">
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
                placeholder="example@email.com"
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#54738C]"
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
                className="w-full pl-10 pr-12 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#54738C]"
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
              className="text-sm text-[#54738C] hover:text-[#54738C]/80"
            >
              비밀번호를 잊으셨나요?
            </button>
          </div>

          {/* Login Button */}
          <button
            type="submit"
            className="w-full bg-[#54738C] text-white py-3 rounded-xl font-medium hover:bg-[#54738C]/90 transition-colors"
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
            className="w-full bg-#[FEE500] text-gray-900 py-3 rounded-xl font-medium hover:bg-yellow-500 transition-colors flex items-center justify-center gap-2 bg-[rgb(254,229,0)]"
          >
            <img src={kakaoLogo} alt="Kakao" className="w-5 h-5" />
            카카오로 시작하기
          </button>

          <button
            onClick={() => handleSocialLogin("google")}
            className="w-full bg-white border border-gray-300 text-gray-900 py-3 rounded-xl font-medium hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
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

        {/* Dev Skip Button */}
        <div className="text-center mt-4">
          <button
            onClick={() => navigate("/home")}
            className="text-sm text-gray-400 hover:text-gray-600 underline"
          >
            개발 전용 건너뛰기
          </button>
        </div>
      </div>
    </div>
  );
}