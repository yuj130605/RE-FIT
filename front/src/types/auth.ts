/** 회원가입 */
export interface SignupRequest {
  email: string;
  password: string;
  nickname: string | null;
}

export interface SignupResponse {
  userId: number;
  email: string;
  nickname: string;
  createdAt: string; 
}

/** 로그인 */
export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  userId: number;
  email: string;
  nickname: string;
  needsOnboarding: boolean;
}

/** 토큰 갱신 */
export interface TokenRefreshResponse {
  userId: number;
  accessToken: string;
}

/** 이메일 / 닉네임 중복 확인 */
export interface CheckEmailResponse {
  available: boolean;
  message:string;
}

export interface CheckNicknameResponse {
  available: boolean;
  message:string;
}

/** 인증 코드 */
export interface SendVerificationRequest {
  email: string;
}

export interface VerifyCodeRequest {
  email: string;
  code: string;
}

export interface VerifyCodeResponse {
  verified: boolean;
}

/** 비밀번호 재설정 */
export interface ResetPasswordRequest {
  email: string;
  code: string;
}
