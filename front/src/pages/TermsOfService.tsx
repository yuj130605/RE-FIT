import { useNavigate } from "react-router";
import { X } from "lucide-react";

export default function TermsOfService() {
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
        <h1 className="text-base font-semibold text-gray-900">서비스 약관</h1>
        <div style={{ width: 40 }} />
      </div>

      <div className="px-4 py-6 space-y-4">
        <section className="bg-white border border-gray-200 rounded-xl p-4">
          <h2 className="text-sm font-semibold mb-2">제1조 (목적)</h2>
          <p className="text-sm text-gray-700">이 약관은 서비스 이용과 관련한 회사와 이용자의 권리, 의무 및 책임사항 등을 규정함을 목적으로 합니다.</p>
        </section>

        <section className="bg-white border border-gray-200 rounded-xl p-4">
          <h2 className="text-sm font-semibold mb-2">제2조 (정의)</h2>
          <p className="text-sm text-gray-700">본 약관에서 사용하는 용어의 정의는 별도의 안내가 없는 한 일반적인 거래 관행에 따릅니다.</p>
        </section>

        <section className="bg-white border border-gray-200 rounded-xl p-4">
          <h2 className="text-sm font-semibold mb-2">제3조 (약관의 변경)</h2>
          <p className="text-sm text-gray-700">회사는 관련 법령을 위배하지 않는 범위에서 본 약관을 변경할 수 있으며, 변경된 약관은 공지 또는 통지한 날로부터 효력이 발생합니다.</p>
        </section>

        <div className="text-xs text-gray-400">최종 수정일: 2026-02-02</div>
      </div>
    </div>
  );
}
