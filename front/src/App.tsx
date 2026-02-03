import { useEffect, useState } from 'react';
import { Provider, useDispatch } from 'react-redux';
import { RouterProvider } from 'react-router';
import { store } from '@/store';
import type { AppDispatch } from '@/store';
import { router } from '@/routes.tsx';
import { refreshTokenApi } from '@/api/auth';
import { getUserProfileApi } from '@/api/user';
import { loginSuccess } from '@/features/auth/authSlice';

function AppInitializer({ children }: { children: React.ReactNode }) {
  const dispatch = useDispatch<AppDispatch>();
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    if (!isInitialized) return;

    // 25분마다 토큰 갱신 (1500초 * 1000)
    // 엑세스 토큰 만료(보통 1시간) 전에 미리 갱신하여 세션 유지
    const intervalId = setInterval(async () => {
      const hasToken = localStorage.getItem('accessToken');
      if (hasToken) {
        try {
          const refreshRes = await refreshTokenApi();
          const newAccessToken = refreshRes.accessToken;
          
          localStorage.setItem('accessToken', newAccessToken);
          // Redux 스토어의 토큰만 업데이트 (import 필요)
          // 여기서는 dispatch를 직접 사용하기 위해 action import가 필요하지만
          // 상단 import가 충돌날 수 있으므로 로컬스토리지 업데이트가 핵심입니다.
          // Redux 상태 동기화를 위해 dispatch 사용
           dispatch({ type: 'auth/updateAccessToken', payload: newAccessToken });
        } catch (error) {
          console.warn("Background silent refresh failed:", error);
          // 백그라운드 갱신 실패 시 로그아웃 하지 않음 (다음 API 호출 시 인터셉터가 처리하도록 둠)
        }
      }
    }, 25 * 60 * 1000);

    return () => clearInterval(intervalId);
  }, [isInitialized, dispatch]);

  useEffect(() => {
    const initAuth = async () => {
      // localStorage에 액세스 토큰이 있는 경우만 시도
      const hasToken = localStorage.getItem('accessToken');
      
      if (hasToken) {
        try {
          // 1. 토큰 갱신 시도 (동시에 유저 ID 확보)
          const refreshRes = await refreshTokenApi();
          const userId = refreshRes.userId;
          const newAccessToken = refreshRes.accessToken;

          // 2. 유저 프로필 상세 조회 (닉네임, 온보딩 여부 확인용)
          const profileRes = await getUserProfileApi(userId);
          
          // 3. Redux 상태 복구
          // 온보딩 여부는 닉네임, 성별, 키, 몸무게, 체형 정보가 모두 있는지로 판단
          const isOnboarded = !!(profileRes.nickname && profileRes.gender && profileRes.height && profileRes.weight && profileRes.bodyTypeId);
          
          dispatch(loginSuccess({
            userId: profileRes.userId,
            nickname: profileRes.nickname,
            accessToken: newAccessToken,
            isOnboarded: isOnboarded
          }));

          // 새로운 토큰 저장
          localStorage.setItem('accessToken', newAccessToken);
        } catch (error) {
          console.error("Auto-login failed:", error);
          localStorage.removeItem('accessToken');
        }
      }
      setIsInitialized(true);
    };

    initAuth();
  }, [dispatch]);

  if (!isInitialized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#54738C]" />
      </div>
    );
  }

  return <>{children}</>;
}

export default function App() {
  return (
    <Provider store={store}>
      <AppInitializer>
        <RouterProvider router={router} />
      </AppInitializer>
    </Provider>
  );
}

