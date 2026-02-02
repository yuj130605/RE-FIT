import { useNavigate } from "react-router";
import { X } from "lucide-react";

export default function PrivacyPolicy() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gray-50 max-w-md mx-auto pb-20">
      <div className="bg-white px-4 py-3 shadow-sm flex items-center justify-between">
        <button onClick={() => {
          if (window.history.state && window.history.state.idx > 0) {
            navigate(-1);
          } else {
            navigate("/home", { replace: true });
          }
        }} className="p-1.5 hover:bg-gray-100 rounded-lg">
          <X className="w-5 h-5 text-gray-600" />
        </button>
        <h1 className="text-base font-semibold text-gray-900">개인정보 처리방침</h1>
        <div style={{ width: 40 }} />
      </div>

      <div className="px-4 py-6 space-y-4">
        <section className="bg-white border border-gray-200 rounded-xl p-4">
          <h2 className="text-sm font-semibold mb-2">1. 수집하는 개인정보 항목</h2>
          <p className="text-sm text-gray-700">서비스 제공을 위해 필요한 최소한의 개인정보(이메일, 닉네임, 프로필 등)를 수집합니다.</p>
        </section>

        <section className="bg-white border border-gray-200 rounded-xl p-4">
          <h2 className="text-sm font-semibold mb-2">2. 개인정보의 수집 및 이용 목적</h2>
          <p className="text-sm text-gray-700">회원관리, 서비스 제공, 문의 응대 및 마케팅 등의 목적으로 개인정보를 이용합니다.</p>
        </section>

        <section className="bg-white border border-gray-200 rounded-xl p-4">
          <h2 className="text-sm font-semibold mb-2">3. 보유 및 이용기간</h2>
          <p className="text-sm text-gray-700">법령에 따른 보존 의무가 있는 경우를 제외하고는 회원 탈퇴 시 지체없이 파기합니다.</p>
        </section>

        <section className="bg-white border border-gray-200 rounded-xl p-4">
          <h2 className="text-sm font-semibold mb-2">4. 이용자의 권리</h2>
          <p className="text-sm text-gray-700">회원은 언제든지 개인정보 열람, 정정, 삭제를 요청할 수 있습니다.</p>
        </section>

        <div className="text-xs text-gray-400">최종 수정일: 2026-02-02</div>
      </div>
    </div>
  );
}
