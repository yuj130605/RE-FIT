import { Navigate, Outlet, useLocation } from "react-router";
import { useSelector } from "react-redux";
import type { RootState } from "@/store";

export default function RequireAuth() {
  const { isAuthenticated, isOnboarded } = useSelector((state: RootState) => state.auth);
  const location = useLocation();

  if (!isAuthenticated) {
    // 로그인하지 않은 사용자는 로그인 페이지로 리다이렉트
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!isOnboarded) {
    // 로그인했지만 온보딩(정보 입력)이 완료되지 않은 경우 온보딩 페이지로 리다이렉트
    return <Navigate to="/onboarding/body-info" replace />;
  }

  return <Outlet />;
}
