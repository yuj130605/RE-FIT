import { api } from '@/api/axios'
import type {
  UserProfile,
  UpdateUserProfilePayload,
  ChangePasswordPayload,
  PurchaseHistoryResponse,
  SalesHistoryResponse,
  PreferenceStyle,
} from '@/types/userTypes'

/**
 * 프로필 조회
 * GET /api/users/{userId}
 */
export const getUserProfileApi = async (
  userId: number | string
): Promise<UserProfile> => {
  const { data } = await api.get(`/api/users/${userId}`)
  return data
}

/**
 * 프로필 수정
 * PATCH /api/users/{userId}
 */
export const updateUserProfileApi = async (
  userId: number | string,
  payload: UpdateUserProfilePayload
): Promise<UserProfile> => {
  const { data } = await api.patch(
    `/api/users/${userId}`,
    payload
  )
  return data
}

/**
 * 비밀번호 변경 (멱등 X)
 * POST /api/users/{userId}/password
 */
export const changePasswordApi = async (
  userId: number | string,
  payload: ChangePasswordPayload
): Promise<void> => {
  await api.post(`/api/users/${userId}/password`, payload)
}

/**
 * 회원 탈퇴
 * DELETE /api/users/{userId}
 */
export const deleteUserApi = async (
  userId: number | string
): Promise<void> => {
  await api.delete(`/api/users/${userId}`)
}

/**
 * 아바타 조회
 * GET /api/users/{userId}/avatar
 */
export const getUserAvatarApi = async (
  userId: number | string
): Promise<{ avatarUrl: string }> => {
  const { data } = await api.get(
    `/api/users/${userId}/avatar`
  )
  return data
}

/**
 * 아바타 수정(생성)
 * PATCH /api/users/{userId}/avatar
 */
export const updateUserAvatarApi = async (
  userId: number | string,
  avatarFile: File
): Promise<{ avatarUrl: string }> => {
  const formData = new FormData()
  formData.append('avatar', avatarFile)

  const { data } = await api.patch(
    `/api/users/${userId}/avatar`,
    formData,
    {
      headers: { 'Content-Type': 'multipart/form-data' },
    }
  )
  return data
}

/**
 * 아바타 삭제
 * DELETE /api/users/{userId}/avatar
 * → 기본 이미지 URL 적용은 서버 책임
 */
export const deleteUserAvatarApi = async (
  userId: number | string
): Promise<void> => {
  await api.delete(`/api/users/${userId}/avatar`)
}

/**
 * 선호 스타일 저장 (단일 / 다중)
 * POST /api/users/{userId}/preference-styles
 */
export const savePreferenceStylesApi = async (
  userId: number | string,
  styleIds: number[]
): Promise<void> => {
  await api.post(
    `/api/users/${userId}/preference-styles`,
    { styleIds }
  )
}

/**
 * 선호 스타일 조회
 * GET /api/users/{userId}/preference-styles
 */
export const getPreferenceStylesApi = async (
  userId: number | string
): Promise<PreferenceStyle[]> => {
  const { data } = await api.get(
    `/api/users/${userId}/preference-styles`
  )
  return data
}

/**
 * 선호 스타일 삭제
 * DELETE /api/users/{userId}/preference-styles?styleIds=1,2
 */
export const deletePreferenceStylesApi = async (
  userId: number | string,
  styleIds: number[]
): Promise<void> => {
  await api.delete(
    `/api/users/${userId}/preference-styles`,
    {
      params: { styleIds: styleIds.join(',') },
    }
  )
}

/**
 * 구매 내역 조회
 * GET /api/users/{userId}/history/purchase
 */
export const getPurchaseHistoryApi = async (
  userId: number | string,
  status: string,
  page = 1
): Promise<PurchaseHistoryResponse> => {
  const { data } = await api.get(
    `/api/users/${userId}/history/purchase`,
    {
      params: { status, page },
    }
  )
  return data
}

/**
 * 판매 내역 조회
 * GET /api/users/{userId}/history/sales
 */
export const getSalesHistoryApi = async (
  userId: number | string,
  status: string,
  page = 1
): Promise<SalesHistoryResponse> => {
  const { data } = await api.get(
    `/api/users/${userId}/history/sales`,
    {
      params: { status, page },
    }
  )
  return data
}