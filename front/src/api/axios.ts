// src/api/axios.ts
import axios from "axios";

export const api = axios.create({
  baseURL: "/api",  
  timeout: 10000,
  withCredentials: true, // 일단 true로 설정
});

// 요청 인터셉터
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("accessToken");
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// 응답 인터셉터
api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const originalRequest = err.config;
    const status = err?.response?.status;
    const errorData = err?.response?.data;

    // 만료된 토큰 에러 처리 (status 401 && error code TOKEN_EXPIRED)
    if (status === 401 && errorData?.error === "TOKEN_EXPIRED" && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        // 리프레시 토큰으로 액세스 토큰 재발급 요청
        // withCredentials: true 로 설정되어 있어 쿠키에 담긴 refreshToken이 자동으로 전송됩니다.
        const response = await axios.post("/api/auth/token/refresh", {}, { withCredentials: true });
        
        const newAccessToken = response.data.accessToken;
        
        if (newAccessToken) {
          localStorage.setItem("accessToken", newAccessToken);
          
          // 기존 요청의 헤더를 새 토큰으로 업데이트 후 재시도
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
          return api(originalRequest);
        }
      } catch (refreshError) {
        // 리프레시 토큰도 만료되었거나 오류 발생 시 로그아웃 처리
        localStorage.removeItem("accessToken");
        if (window.location.pathname !== "/login") {
          window.location.href = "/login";
        }
        return Promise.reject(refreshError);
      }
    }

    // 일반적인 401 에러 (토큰 만료 외의 사유 등)
    if (status === 401) {
      localStorage.removeItem("accessToken");
      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }

    return Promise.reject(err);
  },
);