// src/api/axios.ts
import axios from "axios";

export const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_BASE_URL ||
    "http://localhost:8080",
  timeout: 10000,
  withCredentials: false, // JWT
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
  (err) => {
    const status = err?.response?.status;

    if (status === 401) {
      localStorage.removeItem("accessToken");
      // 여기서 router.push('/login') 가능
    }

    // 개발 환경: 네트워크 에러는 조용히 처리
    if (err.code === 'ERR_NETWORK' || err.message === 'Network Error') {
      // 네트워크 에러를 특별히 표시하지 않음 (개발 환경 mock 데이터 사용)
      return Promise.reject(err);
    }

    return Promise.reject(err);
  },
);