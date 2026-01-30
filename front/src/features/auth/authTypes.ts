export interface AuthState {
  isAuthenticated: boolean;
  userId: number | null;
  nickname: string | null;
  isOnboarded: boolean;
  accessToken: string | null;
}