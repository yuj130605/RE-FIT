import { api } from "@/api/axios";
import type { User, AuthUser } from "@/features/auth/userTypes";
import { mockAuth } from "@/mocks/auth.mock";

const USE_MOCK = import.meta.env.VITE_USE_MOCK === "true";

/**
 * 로그인
 * POST /api/auth/login
 * - access token: response body
 * - refresh token: HttpOnly cookie
 */
export const loginApi = async (
  payload: { email: string; password: string }
): Promise<AuthUser> => {
  const { data } = await api.post<AuthUser>(
    "/api/auth/login",
    payload
  );
  return data;
};

/**
 * 로그아웃
 * POST /api/auth/logout
 */
export const logoutApi = async (): Promise<void> => {
  await api.post("/api/auth/logout");
  localStorage.removeItem("accessToken");
};

/**
 * 회원가입
 * POST /api/auth/signup
 */
export const signupApi = async (
  payload: {email:string; password:string; nickname:string}
): Promise<User> => { // 서버로부터 User 정보를 반환받음
  const { data } = await api.post<User>(
    "/api/auth/signup",
    payload,
  );
  return data;
};

  /////////////////////여기까지 함.

/**
 * 이메일 중복 확인
 * GET /api/auth/check-email?email=
 */
export const checkEmailApi = async (
  email: string,
): Promise<{ available: boolean }> => {
  const { data } = await api.get("/api/auth/check-email", {
    params: { email },
  });
  return data;
};

/**
 * 닉네임 중복 확인
 * GET /api/auth/check-nickname?nickname=
 */
export const checkNicknameApi = async (
  nickname: string,
): Promise<{ available: boolean }> => {
  const { data } = await api.get("/api/auth/check-nickname", {
    params: { nickname },
  });
  return data;
};

/**
 * 인증 코드 전송
 * POST /api/auth/verification-code/send
 */
export const sendVerificationCodeApi = async (
  email: string,
): Promise<void> => {
  await api.post("/api/auth/verification-code/send", { email });
};

/**
 * 인증 코드 확인
 * POST /api/auth/verification-code/verify
 */
export const verifyCodeApi = async (
  email: string,
  code: string,
): Promise<void> => {
  await api.post("/api/auth/verification-code/verify", {
    email,
    code,
  });
};

/**
 * 비밀번호 재설정 인증 코드 발송
 * POST /api/auth/password/send-code
 */
export const sendPasswordResetCodeApi = async (
  email: string,
): Promise<void> => {
  await api.post("/api/auth/password/send-code", { email });
};

/**
 * 임시 비밀번호 발급
 * POST /api/auth/password/reset
 */
export const resetPasswordApi = async (
  email: string,
  code: string,
): Promise<void> => {
  await api.post("/api/auth/password/reset", {
    email,
    code,
  });
};

/**
 * 액세스 토큰 갱신
 * POST /api/auth/refresh
 * - refresh token은 HttpOnly cookie로 자동 전송됨
 */
export const refreshTokenApi =
  async (): Promise<AuthResponse> => {
    const { data } = await api.post<AuthResponse>(
      "/api/auth/refresh",
    );
    return data;
  };