import { useState } from "react";
import { useNavigate } from "react-router";
import { Mail, ArrowLeft, CheckCircle } from "lucide-react";
import refitLogo from "@/assets/REFIT_logo.png";
import { sendPasswordResetCodeApi } from "@/api/auth";

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    // 이메일 유효성 검증
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError("올바른 이메일 주소를 입력해주세요.");
      return;
    }

    setIsLoading(true);
    try {
      await sendPasswordResetCodeApi({ email });
      console.log("비밀번호 재설정 이메일 전송:", email);
      setIsSubmitted(true);
    } catch (err) {
      setError("이메일 전송에 실패했습니다. 가입 정보를 다시 확인해주세요.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleBack = () => {
    navigate("/login");
  };

  if (isSubmitted) {
    return (
      <div className="min-h-screen bg-white max-w-md mx-auto flex flex-col">
        <div className="flex-1 flex flex-col justify-center px-6 py-12">
          {/* Success Icon */}
          <div className="text-center mb-8">
            <div className="w-20 h-20 bg-[#54738C]/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-12 h-12 text-[#54738C]" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">
              이메일을 확인해주세요
            </h1>
            <p className="text-gray-600">
              비밀번호 재설정 인증 코드를 <br />
              <span className="font-semibold text-[#54738C]">{email}</span>로 전송했습니다.
            </p>
          </div>

          {/* Info Box */}
          <div className="bg-[#F4F7F8] rounded-xl p-4 mb-8">
            <p className="text-sm text-gray-700 mb-2">
              💡 <strong>이메일이 오지 않았나요?</strong>
            </p>
            <ul className="text-sm text-gray-600 space-y-1 ml-4">
              <li>• 스팸 메일함을 확인해주세요</li>
              <li>• 이메일 주소가 올바른지 확인해주세요</li>
              <li>• 몇 분 정도 시간이 걸릴 수 있습니다</li>
            </ul>
          </div>

          {/* Buttons */}
          <div className="space-y-3">
            <button
              onClick={() => navigate("/reset-password", { state: { email } })}
              className="w-full py-3 bg-[#54738C] text-white rounded-xl font-medium hover:bg-[#54738C]/90 transition-colors"
            >
              인증 코드 입력하기
            </button>
            <button
              onClick={() => {
                setIsSubmitted(false);
                setEmail("");
              }}
              className="w-full py-3 border border-[#54738C] text-[#54738C] rounded-xl font-medium hover:bg-[#54738C]/5 transition-colors"
            >
              다시 보내기
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white max-w-md mx-auto flex flex-col">
      {/* Header */}
      <div className="sticky top-0 bg-white border-b border-gray-200 px-4 py-4 flex items-center z-10">
        <button
          onClick={handleBack}
          className="w-10 h-10 flex items-center justify-center hover:bg-gray-100 rounded-full transition-colors"
        >
          <ArrowLeft className="w-6 h-6 text-gray-700" />
        </button>
        <h1 className="flex-1 text-center text-lg font-semibold text-gray-900 pr-10">
          비밀번호 찾기
        </h1>
      </div>

      <div className="flex-1 flex flex-col justify-center px-6 py-12">
        {/* Logo */}
        <div className="text-center mb-8">
          <img src={refitLogo} alt="RE:FIT" className="h-10 mx-auto mb-6" />
          <h2 className="text-xl font-bold text-gray-900 mb-2">
            비밀번호를 잊으셨나요?
          </h2>
          <p className="text-gray-600 text-sm">
            가입하신 이메일 주소를 입력하시면 <br />
            비밀번호 재설정 인증 코드를 보내드립니다.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              이메일
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError("");
                }}
                placeholder="example@email.com"
                className={`w-full pl-10 pr-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#54738C] ${
                  error ? "border-red-500" : "border-gray-300"
                }`}
                required
              />
            </div>
            {error && (
              <p className="text-red-500 text-sm mt-2">{error}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className={`w-full bg-[#54738C] text-white py-3 rounded-xl font-medium hover:bg-[#54738C]/90 transition-colors mt-6 ${
                isLoading ? "opacity-50 cursor-not-allowed" : ""
            }`}
          >
            {isLoading ? "전송 중..." : "인증 코드 보내기"}
          </button>
        </form>

        {/* Back to Login */}
        <div className="text-center mt-6">
          <button
            onClick={handleBack}
            className="text-sm text-gray-600 hover:text-gray-800"
          >
            로그인으로 돌아가기
          </button>
        </div>
      </div>
    </div>
  );
}
