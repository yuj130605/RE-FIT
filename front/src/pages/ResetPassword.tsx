import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router";
import { ArrowLeft, KeyRound, CheckCircle, Mail } from "lucide-react";
import refitLogo from "@/assets/REFIT_logo.png";
import { resetPasswordApi } from "@/api/auth";

export default function ResetPassword() {
  const navigate = useNavigate();
  const location = useLocation();
  const email = location.state?.email;

  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    if (!email) {
      alert("잘못된 접근입니다.");
      navigate("/login");
    }
  }, [email, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code) return;
    setError("");
    setIsLoading(true);

    try {
      // 백엔드에서 코드 검증 + 임시 비밀번호 생성/발송을 한번에 처리
      // (verifyCodeApi를 먼저 호출하면 코드가 삭제되어 resetPasswordApi에서 실패함)
      await resetPasswordApi({ email, code });
      setIsSuccess(true);
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.message || "비밀번호 재설정에 실패했습니다.");
    } finally {
      setIsLoading(false);
    }
  };

  if (!email) return null;

  // 성공 화면
  if (isSuccess) {
    return (
      <div className="min-h-screen bg-white max-w-md mx-auto flex flex-col">
        <div className="flex-1 flex flex-col justify-center px-6 py-12">
          <div className="text-center mb-8">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-12 h-12 text-green-500" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">
              임시 비밀번호 발송 완료
            </h1>
            <p className="text-gray-600">
              <span className="font-semibold text-[#54738C]">{email}</span>로<br />
              임시 비밀번호를 전송했습니다.
            </p>
          </div>

          <div className="bg-[#F4F7F8] rounded-xl p-4 mb-8">
            <div className="flex items-center gap-2 mb-2">
              <Mail className="w-5 h-5 text-[#54738C]" />
              <p className="text-sm font-medium text-gray-700">이메일을 확인해주세요</p>
            </div>
            <p className="text-sm text-gray-600">
              이메일로 발송된 임시 비밀번호로 로그인한 후,<br />
              마이페이지에서 비밀번호를 변경해주세요.
            </p>
          </div>

          <button
            onClick={() => navigate("/login")}
            className="w-full bg-[#54738C] text-white py-3 rounded-xl font-medium hover:bg-[#54738C]/90 transition-colors"
          >
            로그인으로 이동
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white max-w-md mx-auto flex flex-col">
      {/* Header */}
      <div className="sticky top-0 bg-white border-b border-gray-200 px-4 py-4 flex items-center z-10">
        <button
          onClick={() => navigate("/forgot-password")}
          className="w-10 h-10 flex items-center justify-center hover:bg-gray-100 rounded-full transition-colors"
        >
          <ArrowLeft className="w-6 h-6 text-gray-700" />
        </button>
        <h1 className="flex-1 text-center text-lg font-semibold text-gray-900 pr-10">
          비밀번호 재설정
        </h1>
      </div>

      <div className="flex-1 flex flex-col justify-center px-6 py-12">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-[#54738C]/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <KeyRound className="w-8 h-8 text-[#54738C]" />
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">
            인증 코드 입력
          </h2>
          <p className="text-gray-600 text-sm">
            <span className="font-medium">{email}</span>로 전송된<br/>
            6자리 인증 코드를 입력해주세요.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              인증 코드
            </label>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="123456"
              maxLength={6}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#54738C] text-center text-lg tracking-widest"
              required
            />
          </div>
          {error && <p className="text-red-500 text-sm text-center">{error}</p>}
          
          <button
            type="submit"
            disabled={isLoading || code.length !== 6}
            className="w-full bg-[#54738C] text-white py-3 rounded-xl font-medium hover:bg-[#54738C]/90 transition-colors mt-4 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? "처리 중..." : "임시 비밀번호 발급받기"}
          </button>
        </form>

        <p className="text-center text-sm text-gray-500 mt-6">
          인증 코드가 오지 않았나요?{" "}
          <button
            onClick={() => navigate("/forgot-password")}
            className="text-[#54738C] font-medium hover:underline"
          >
            다시 요청하기
          </button>
        </p>
      </div>
    </div>
  );
}
