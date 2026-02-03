import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { Mail, Lock, Eye, EyeOff, User, Check } from "lucide-react";
import { useDispatch } from "react-redux";
import { loginSuccess } from "@/features/auth/authSlice";
import type { AppDispatch } from "@/store";
import { signupApi, checkEmailApi, checkNicknameApi, loginApi, sendVerificationCodeApi, verifyCodeApi } from "@/api/auth";
import refitLogo from "@/assets/REFIT_logo.png";
import googleLogo from "@/assets/google_logo.png";
import kakaoLogo from "@/assets/kakao_logo.png";

export default function Signup() {
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const [email, setEmail] = useState("");
  const [nickname, setNickname] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [emailChecked, setEmailChecked] = useState(false);
  const [nicknameChecked, setNicknameChecked] = useState(false);

  const [verificationCode, setVerificationCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [isVerified, setIsVerified] = useState(false);
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => {
        setToastMessage("");
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // 이메일 유효성 검증
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setToastMessage("올바른 이메일 주소를 입력해주세요.");
      return;
    }

    if (password !== confirmPassword) {
      setToastMessage("비밀번호가 일치하지 않습니다.");
      return;
    }

    if (!emailChecked) {
      setToastMessage("이메일 중복 확인을 해주세요.");
      return;
    }

    if (!isVerified) {
      setToastMessage("이메일 인증을 완료해주세요.");
      return;
    }

    if (!nicknameChecked) {
      setToastMessage("닉네임 중복 확인을 해주세요.");
      return;
    }

    try {
      // 1. 회원가입 요청
      await signupApi({ email, password, nickname });

      // 2. 자동 로그인 요청
      const loginResponse = await loginApi({ email, password });

      // 3. Redux 상태 갱신
      dispatch(
        loginSuccess({
          userId: loginResponse.userId,
          nickname: loginResponse.nickname,
          accessToken: loginResponse.accessToken,
          isOnboarded: !loginResponse.needsOnboarding,
        })
      );

      // 4. 토큰 저장
      localStorage.setItem("accessToken", loginResponse.accessToken);

      navigate("/onboarding/body-info");

    } catch (err: any) {
      console.error(err);
      setToastMessage(err.response?.data?.message || "회원가입에 실패했습니다.");
    }
  };

  const handleCheckEmail = async () => {
    if (!email) {
      setToastMessage("이메일을 입력해주세요.");
      return;
    }
    try {
      const response = await checkEmailApi(email);
      if (response.available) {
        setEmailChecked(true);
        setToastMessage("사용 가능한 이메일입니다. 인증 코드를 발송해주세요.");
      } else {
        setEmailChecked(false);
        setToastMessage("이미 사용 중인 이메일입니다.");
      }
    } catch (err) {
      console.error(err);
      setToastMessage("이메일 확인 중 오류가 발생했습니다.");
    }
  };

  const handleSendVerificationCode = async () => {
    setIsSendingCode(true);
    try {
      await sendVerificationCodeApi({ email });
      setCodeSent(true);
      setToastMessage("인증 코드가 이메일로 전송되었습니다.");
    } catch (err) {
      console.error(err);
      setToastMessage("인증 코드 전송 실패");
    } finally {
      setIsSendingCode(false);
    }
  };

  const handleVerifyCode = async () => {
    try {
      const response = await verifyCodeApi({ email, code: verificationCode });
      if (response.verified) {
        setIsVerified(true);
        setToastMessage("이메일 인증이 완료되었습니다.");
      } else {
        setToastMessage("인증 코드가 일치하지 않습니다.");
      }
    } catch (err) {
      console.error(err);
      setToastMessage("인증 실패");
    }
  };

  const handleCheckNickname = async () => {
    if (!nickname) {
      setToastMessage("닉네임을 입력해주세요.");
      return;
    }
    try {
      const response = await checkNicknameApi(nickname);
      if (response.available) {
        setNicknameChecked(true);
        setToastMessage("사용 가능한 닉네임입니다.");
      } else {
        setNicknameChecked(false);
        setToastMessage("이미 사용 중인 닉네임입니다.");
      }
      // setTimer(300); // 5분 // This line was in the provided diff but seems misplaced.
    } catch (err) {
      console.error(err);
      setToastMessage("닉네임 확인 중 오류가 발생했습니다.");
      // alert("인증 코드 발송에 실패했습니다."); // This line was in the provided diff but seems misplaced.
    }
  };

  const handleSocialSignup = (provider: string) => {
    // OAuth 엔드포인트로 리다이렉트 (Login.tsx 참고)
    let baseUrl = import.meta.env.VITE_API_BASE_URL;

    // 카카오 로그인 시 .nip.io 제거
    if (provider === "kakao" && baseUrl.includes(".nip.io")) {
      baseUrl = baseUrl.replace(".nip.io", "");
    }

    window.location.href = `${baseUrl}/oauth2/authorization/${provider}`;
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
        <form onSubmit={handleSubmit} noValidate className="space-y-4 mb-6">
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
                    setCodeSent(false);
                    setIsVerified(false);
                  }}
                  placeholder="example@email.com"
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#54738C]"
                  required
                  disabled={isVerified}
                />
              </div>
              <button
                type="button"
                onClick={handleCheckEmail}
                disabled={isVerified || emailChecked}
                className={`px-4 py-3 rounded-2xl font-medium transition-colors whitespace-nowrap ${isVerified || emailChecked
                  ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                  : "bg-[#54738C] text-white hover:bg-[#54738C]/90"
                  }`}
              >
                중복확인
              </button>
            </div>
            {emailChecked && !isVerified && (
              <div className="mt-2">
                <div className="text-sm text-green-600 flex items-center gap-1 mb-2">
                  <Check className="w-4 h-4" />
                  <span>사용 가능한 이메일입니다</span>
                </div>
                {!codeSent ? (
                  <button
                    type="button"
                    onClick={handleSendVerificationCode}
                    disabled={isSendingCode}
                    className={`w-full py-3 text-white rounded-2xl font-medium transition-colors ${isSendingCode
                      ? "bg-gray-400 cursor-not-allowed"
                      : "bg-[#54738C] hover:bg-[#54738C]/90"
                      }`}
                  >
                    {isSendingCode ? "전송 중..." : "인증 코드 전송"}
                  </button>
                ) : (
                  <div className="flex gap-2 mt-2 w-full">
                    <input
                      type="text"
                      value={verificationCode}
                      onChange={(e) => setVerificationCode(e.target.value)}
                      placeholder="인증 코드 입력"
                      className="flex-1 min-w-0 px-4 py-3 border border-gray-300 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#54738C]"
                    />
                    <button
                      type="button"
                      onClick={handleVerifyCode}
                      className="px-4 py-3 bg-[#54738C] text-white rounded-2xl font-medium hover:bg-[#54738C]/90 whitespace-nowrap"
                    >
                      인증 확인
                    </button>
                  </div>
                )}
              </div>
            )}
            {isVerified && (
              <div className="flex items-center gap-1 mt-2 text-sm text-green-600">
                <Check className="w-4 h-4" />
                <span>이메일 인증 완료</span>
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
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#54738C]"
                  required
                />
              </div>
              <button
                type="button"
                onClick={handleCheckNickname}
                className="px-4 py-3 bg-[#54738C] text-white rounded-2xl font-medium hover:bg-[#54738C]/90 transition-colors whitespace-nowrap"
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
                className="w-full pl-10 pr-12 py-3 border border-gray-300 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#54738C]"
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
                className={`w-full pl-10 pr-4 py-3 border rounded-2xl focus:outline-none focus:ring-2 transition-colors ${confirmPassword
                  ? password === confirmPassword
                    ? "border-green-500 focus:ring-green-500"
                    : "border-red-500 focus:ring-red-500"
                  : "border-gray-300 focus:ring-[#54738C]"
                  }`}
                required
              />
            </div>
            {confirmPassword && (
              <p className={`text-xs mt-1 ml-1 ${password === confirmPassword ? "text-green-600" : "text-red-500"
                }`}>
                {password === confirmPassword ? "비밀번호가 일치합니다." : "비밀번호가 일치하지 않습니다."}
              </p>
            )}
          </div>

          {/* Signup Button */}
          <button
            type="submit"
            className="w-full bg-[#54738C] text-white py-3 rounded-2xl font-medium hover:bg-[#54738C]/90 transition-colors mt-6"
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
            className="w-full bg-[rgb(254,229,0)] text-gray-900 py-3 rounded-2xl font-medium hover:bg-yellow-500 transition-colors flex items-center justify-center gap-2"
          >
            <img src={kakaoLogo} alt="Kakao" className="w-5 h-5" />
            카카오로 시작하기
          </button>

          <button
            onClick={() => handleSocialSignup("google")}
            className="w-full bg-white border border-gray-300 text-gray-900 py-3 rounded-2xl font-medium hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
          >
            <img src={googleLogo} alt="Google" className="w-5 h-5" />
            구글로 시작하기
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