import { api } from "@/api/axios";
import type {
  SignupRequest,
  SignupResponse,
  LoginRequest,
  LoginResponse,
  TokenRefreshResponse,
  CheckEmailResponse,
  CheckNicknameResponse,
  SendVerificationRequest,
  VerifyCodeRequest,
  VerifyCodeResponse,
  ResetPasswordRequest,
} from "@/types/auth";

/**
 * 회원가입
 * POST /api/auth/signup
 */
export const signupApi = async (
  payload: SignupRequest,
): Promise<SignupResponse> => {
  const { data } = await api.post<SignupResponse>(
    "/auth/signup",
    payload,
  );
  return data;
};

/**
 * 로그인
 * POST /api/auth/login
 * (Refresh Token은 HttpOnly Cookie로 자동 설정됨)
 */
export const loginApi = async (
  payload: LoginRequest,
): Promise<LoginResponse> => {
  const { data } = await api.post<LoginResponse>(
    "/auth/login",
    payload,
  );
  return data;
};

/**
 * 로그아웃
 * POST /api/auth/logout
 */
export const logoutApi = async (): Promise<string> => {
  const { data } = await api.post<string>(
    "/auth/logout",
  );
  return data;
};

/**
 * Access Token 갱신
 * POST /api/auth/token/refresh
 */
export const refreshTokenApi = async (): Promise<
  TokenRefreshResponse
> => {
  const { data } =
    await api.post<TokenRefreshResponse>(
      "/auth/token/refresh",
    );
  return data;
};

/**
 * 이메일 중복 확인
 * GET /api/auth/check-email
 */
export const checkEmailApi = async (
  email: string,
): Promise<CheckEmailResponse> => {
  const { data } =
    await api.get<CheckEmailResponse>(
      "/auth/check-email",
      { params: { email } },
    );
  return data;
};

/**
 * 닉네임 중복 확인
 * GET /api/auth/check-nickname
 */
export const checkNicknameApi = async (
  nickname: string,
): Promise<CheckNicknameResponse> => {
  const { data } =
    await api.get<CheckNicknameResponse>(
      "/auth/check-nickname",
      { params: { nickname } },
    );
  return data;
};

/**
 * 회원가입/이메일 인증 코드 전송
 * POST /api/auth/verification-code/send
 */
export const sendVerificationCodeApi = async (
  payload: SendVerificationRequest,
): Promise<string> => {
  const { data } = await api.post<string>(
    "/auth/verification-code/send",
    payload,
  );
  return data;
};

/**
 * 인증 코드 확인
 * POST /api/auth/verification-code/verify
 */
export const verifyCodeApi = async (
  payload: VerifyCodeRequest,
): Promise<VerifyCodeResponse> => {
  const { data } =
    await api.post<VerifyCodeResponse>(
      "/auth/verification-code/verify",
      payload,
    );
  return data;
};

/**
 * 비밀번호 재설정 인증 코드 전송
 * POST /api/auth/password/send-code
 */
export const sendPasswordResetCodeApi = async (
  payload: SendVerificationRequest,
): Promise<string> => {
  const { data } = await api.post<string>(
    "/auth/password/send-code",
    payload,
  );
  return data;
};

/**
 * 비밀번호 재설정 인증 코드 확인
 * POST /api/auth/password/verify-code
 */
export const verifyResetCodeApi = async (
  payload: VerifyCodeRequest,
): Promise<VerifyCodeResponse> => {
  const { data } = await api.post<VerifyCodeResponse>(
    "/auth/password/verify-code",
    payload,
  );
  return data;
};

/**
 * 비밀번호 재설정
 * POST /api/auth/password/reset
 */
export const resetPasswordApi = async (
  payload: ResetPasswordRequest,
): Promise<string> => {
  const { data } = await api.post<string>(
    "/auth/password/reset",
    payload,
  );
  return data;
};
