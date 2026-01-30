import { useState } from "react";
import { useNavigate } from "react-router";
import { Mail, Lock, Eye, EyeOff, User, Check } from "lucide-react";
import refitLogo from "@/assets/REFIT_logo.png";

export default function Signup() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [nickname, setNickname] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [emailChecked, setEmailChecked] = useState(false);
  const [nicknameChecked, setNicknameChecked] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      alert("비밀번호가 일치하지 않습니다.");
      return;
    }
    // TODO: API 연동
    navigate("/onboarding/body-info");
  };

  const handleCheckEmail = () => {
    // TODO: 이메일 중복 확인 API
    setEmailChecked(true);
  };

  const handleCheckNickname = () => {
    // TODO: 닉네임 중복 확인 API
    setNicknameChecked(true);
  };

  const handleSocialSignup = (provider: string) => {
    // TODO: OAuth 회원가입
    console.log(`${provider} 회원가입`);
    navigate("/onboarding/body-info");
  };

  return (
    <div className="min-h-screen bg-white max-w-md mx-auto flex flex-col">
      <div className="flex-1 px-6 py-8">
        {/* Header */}
        <div className="mb-8 flex flex-col items-center">
          <img src={refitLogo} alt="RE:FIT" className="h-12 mb-4" />
          <p className="text-gray-500">과 함께 시작하세요</p>
        </div>

        {/* Signup Form */}
        <form onSubmit={handleSubmit} className="space-y-4 mb-6">
          {/* Email */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              이메일
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setEmailChecked(false);
                  }}
                  placeholder="example@email.com"
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#54738C]"
                  required
                />
              </div>
              <button
                type="button"
                onClick={handleCheckEmail}
                className="px-4 py-3 bg-[#54738C] text-white rounded-xl font-medium hover:bg-[#54738C]/90 transition-colors whitespace-nowrap"
              >
                중복확인
              </button>
            </div>
            {emailChecked && (
              <div className="flex items-center gap-1 mt-2 text-sm text-green-600">
                <Check className="w-4 h-4" />
                <span>사용 가능한 이메일입니다</span>
              </div>
            )}
          </div>

          {/* Nickname */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              닉네임
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  value={nickname}
                  onChange={(e) => {
                    setNickname(e.target.value);
                    setNicknameChecked(false);
                  }}
                  placeholder="닉네임을 입력하세요"
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#54738C]"
                  required
                />
              </div>
              <button
                type="button"
                onClick={handleCheckNickname}
                className="px-4 py-3 bg-[#54738C] text-white rounded-xl font-medium hover:bg-[#54738C]/90 transition-colors whitespace-nowrap"
              >
                중복확인
              </button>
            </div>
            {nicknameChecked && (
              <div className="flex items-center gap-1 mt-2 text-sm text-green-600">
                <Check className="w-4 h-4" />
                <span>사용 가능한 닉네임입니다</span>
              </div>
            )}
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
                placeholder="8자 이상 입력하세요"
                className="w-full pl-10 pr-12 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#54738C]"
                minLength={8}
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

          {/* Confirm Password */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              비밀번호 확인
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type={showPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="비밀번호를 다시 입력하세요"
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#54738C]"
                required
              />
            </div>
          </div>

          {/* Signup Button */}
          <button
            type="submit"
            className="w-full bg-[#54738C] text-white py-3 rounded-xl font-medium hover:bg-[#54738C]/90 transition-colors mt-6"
          >
            회원가입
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

        {/* Social Signup */}
        <div className="space-y-3">
          <button
            onClick={() => handleSocialSignup("kakao")}
            className="w-full bg-yellow-400 text-gray-900 py-3 rounded-xl font-medium hover:bg-yellow-500 transition-colors flex items-center justify-center gap-2"
          >
            <span className="font-bold">K</span>
            카카오로 가입하기
          </button>
          <button
            onClick={() => handleSocialSignup("naver")}
            className="w-full bg-green-500 text-white py-3 rounded-xl font-medium hover:bg-green-600 transition-colors flex items-center justify-center gap-2"
          >
            <span className="font-bold">N</span>
            네이버로 가입하기
          </button>
          <button
            onClick={() => handleSocialSignup("google")}
            className="w-full bg-white border border-gray-300 text-gray-900 py-3 rounded-xl font-medium hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
          >
            <span className="font-bold">G</span>
            구글로 가입하기
          </button>
        </div>

        {/* Login Link */}
        <div className="text-center mt-6">
          <span className="text-gray-600">이미 회원이신가요? </span>
          <button
            onClick={() => navigate("/login")}
            className="text-[#54738C] font-medium hover:text-[#54738C]/80"
          >
            로그인
          </button>
        </div>
      </div>
    </div>
  );
}