// src/api/axios.ts
import axios from "axios";
import type { InternalAxiosRequestConfig } from "axios";

// 갱신 중임을 나타내는 플래그와 대기 중인 요청 큐
let isRefreshing = false;
let failedQueue: any[] = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

export const api = axios.create({
  baseURL: "/api",
  timeout: 10000,
  withCredentials: true,
});

// 요청 인터셉터
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("accessToken");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// 응답 인터셉터
api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const originalRequest = err.config as InternalAxiosRequestConfig & { _retry?: boolean };
    const status = err?.response?.status;
    const url = originalRequest.url ?? "";

    // 로그인, 회원가입, 토큰 갱신 요청 자체에서 401이 나면 즉시 실패 처리 (무한 루프 방지)
    if (url.includes("/auth/login") || url.includes("/auth/token/refresh") || url.includes("/auth/signup")) {
      return Promise.reject(err);
    }

    // 401 Unauthorized 에러 발생 시 토큰 갱신 시도
    if (status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        console.debug("[Auth] 리프레시 진행 중... 요청 큐에 추가:", url);
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return api(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      console.debug("[Auth] 액세스 토큰 만료. 갱신 시도 중...");
      originalRequest._retry = true;
      isRefreshing = true;

      try {
        // 리프레시 토큰으로 액세스 토큰 재발급 요청 (Vite 프록시 사용)
        const response = await axios.post("/api/auth/token/refresh", {}, {
          withCredentials: true
        });

        const { accessToken } = response.data;

        if (accessToken) {
          console.debug("[Auth] 토큰 갱신 성공!");
          localStorage.setItem("accessToken", accessToken);

          // 헤더 업데이트
          api.defaults.headers.common["Authorization"] = `Bearer ${accessToken}`;
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;

          processQueue(null, accessToken);
          return api(originalRequest);
        } else {
          throw new Error("응답에 액세스 토큰이 없습니다.");
        }
      } catch (refreshError: any) {
        console.error("[Auth] 토큰 갱신 실패. 로그아웃 처리합니다.");
        processQueue(refreshError, null);

        localStorage.removeItem("accessToken");
        if (window.location.pathname !== "/login") {
          window.location.href = "/login";
        }
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    // 401 에러이고 이미 리트라이를 했거나 위 조건에 해당하지 않는 경우
    if (status === 401) {
      console.warn("[Auth] 최종 401 에러 발생. 세션을 종료합니다.");
      localStorage.removeItem("accessToken");
      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }

    return Promise.reject(err);
  },
);
