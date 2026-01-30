export type UserRole = 'ROLE_USER' | 'ROLE_ADMIN'
export type Gender = 'M' | 'F'

export interface User {
  userId: number
  email: string
  nickname: string
  gender: Gender
  height: number
  weight: number
  bodyTypeId: number
  avatarUrl: string
  role: UserRole
  provider?: string | null
  createdAt: string // ISO
}

export interface AuthUser {
  accessToken: string;
  user: User;
}

// User Profile (API 응답)
export interface UserProfile {
  userId: number
  email: string
  nickname: string
  gender: Gender
  height: number
  weight: number
  bodyTypeId: number
  bodyTypeName: string
  avatarUrl: string
  provider?: string | null
  createdAt: string
}

// Update User Profile Payload
export interface UpdateUserProfilePayload {
  nickname?: string
  gender?: Gender
  height?: number
  weight?: number
  bodyTypeId?: number
}

// Change Password Payload
export interface ChangePasswordPayload {
  currentPassword: string
  newPassword: string
}

// Purchase & Sales History
export interface PurchaseHistoryResponse {
  items: any[]
  totalCount: number
  page: number
}

export interface SalesHistoryResponse {
  items: any[]
  totalCount: number
  page: number
}

// Preference Style
export interface PreferenceStyle {
  styleId: number
  styleName: string
}