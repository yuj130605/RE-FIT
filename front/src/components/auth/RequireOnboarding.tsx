import { Navigate, Outlet } from "react-router";
import { useSelector } from "react-redux";
import type { RootState } from "@/store";

export default function RequireOnboarding() {
  const { isAuthenticated, isOnboarded } = useSelector((state: RootState) => state.auth);

  if (isAuthenticated && !isOnboarded) {
    // 로그인했지만 온보딩이 완료되지 않은 경우 온보딩 페이지로 리다이렉트
    return <Navigate to="/onboarding/body-info" replace />;
  }

  // 로그인하지 않았거나, 로그인하고 온보딩도 완료한 경우 접근 허용
  return <Outlet />;
}
