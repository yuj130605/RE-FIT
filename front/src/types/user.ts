export interface UserProfileResponse {
  userId: number;
  email?: string;
  nickname: string;
  gender?: string;
  height?: number;
  weight?: number;
  bodyTypeId?: number;
  bodyTypeName?: string;
  avatarUrl?: string;
  provider?: string;
  createdAt?: string;
}

export interface UpdateProfileRequest {
  nickname?: string;
  gender?: string;
  height?: number;
  weight?: number;
  bodyTypeId?: number;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface DeleteAccountRequest {
  password?: string;
}

export interface AvatarResponse {
  avatarUrl: string;
  realismLevel: number;
}

export interface UserPreferenceStylesResponse {
  styleIds: number[];
}

export interface SaveUserPreferenceStylesRequest {
  styleIds: number[];
}
