import { api } from "@/api/axios";
import type { PageResponse } from "@/types/common";
import type {
  UserProfileResponse,
  UpdateProfileRequest,
  ChangePasswordRequest,
  DeleteAccountRequest,
  AvatarResponse,
  UserPreferenceStylesResponse,
  SaveUserPreferenceStylesRequest,
} from "@/types/user";
import type { TradeHistoryResponse } from "@/types/trade";

/**
 * 사용자 프로필 조회
 * GET /api/users/{userId}
 */
export const getUserProfileApi = async (
  userId: number,
): Promise<UserProfileResponse> => {
  const { data } = await api.get<UserProfileResponse>(
    `/api/users/${userId}`,
  );
  return data;
};

/**
 * 사용자 프로필 수정
 * PATCH /api/users/{userId}
 */
export const updateUserProfileApi = async (
  userId: number,
  payload: UpdateProfileRequest,
): Promise<UserProfileResponse> => {
  const { data } = await api.patch<UserProfileResponse>(
    `/api/users/${userId}`,
    payload,
  );
  return data;
};

/**
 * 비밀번호 변경
 * POST /api/users/{userId}/password
 */
export const changePasswordApi = async (
  userId: number,
  payload: ChangePasswordRequest,
): Promise<string> => {
  const { data } = await api.post<string>(
    `/api/users/${userId}/password`,
    payload,
  );
  return data;
};

/**
 * 회원 탈퇴
 * DELETE /api/users/{userId}
 */
export const deleteAccountApi = async (
  userId: number,
  payload: DeleteAccountRequest,
): Promise<string> => {
  const { data } = await api.delete<string>(
    `/api/users/${userId}`,
    { data: payload },
  );
  return data;
};

/**
 * 사용자 아바타 조회
 * GET /api/users/{userId}/avatar
 */
export const getUserAvatarApi = async (
  userId: number,
): Promise<AvatarResponse> => {
  const { data } = await api.get<AvatarResponse>(
    `/api/users/${userId}/avatar`,
  );
  return data;
};

/**
 * 사용자 아바타 업데이트 (multipart)
 * PATCH /api/users/{userId}/avatar
 */
export const updateUserAvatarApi = async (
  userId: number,
  image: File,
  realismLevel?: number,
): Promise<string> => {
  const formData = new FormData();
  formData.append("image", image);
  if (realismLevel !== undefined) {
    formData.append("realismLevel", String(realismLevel));
  }

  const { data } = await api.patch<string>(
    `/api/users/${userId}/avatar`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    },
  );
  return data;
};

/**
 * 사용자 아바타 삭제
 * DELETE /api/users/{userId}/avatar
 */
export const deleteUserAvatarApi = async (
  userId: number,
): Promise<string> => {
  const { data } = await api.delete<string>(
    `/api/users/${userId}/avatar`,
  );
  return data;
};

/**
 * 사용자 선호 스타일 조회
 * GET /api/users/{userId}/preference-styles
 */
export const getUserPreferenceStylesApi = async (
  userId: number,
): Promise<UserPreferenceStylesResponse> => {
  const { data } =
    await api.get<UserPreferenceStylesResponse>(
      `/api/users/${userId}/preference-styles`,
    );
  return data;
};

/**
 * 사용자 선호 스타일 저장
 * POST /api/users/{userId}/preference-styles
 */
export const saveUserPreferenceStylesApi = async (
  userId: number,
  payload: SaveUserPreferenceStylesRequest,
): Promise<void> => {
  await api.post(
    `/api/users/${userId}/preference-styles`,
    payload,
  );
};

/**
 * 사용자 선호 스타일 삭제
 * DELETE /api/users/{userId}/preference-styles
 */
export const deleteUserPreferenceStylesApi = async (
  userId: number,
  styleIds: number[],
): Promise<void> => {
  await api.delete(
    `/api/users/${userId}/preference-styles`,
    {
      params: { styleIds },
    },
  );
};

/**
 * 사용자 구매 내역 조회
 * GET /api/users/{userId}/history/purchase
 */
export const getUserPurchaseHistoryApi = async (
  userId: number,
  params?: {
    status?: string;
    page?: number; // 1부터
  },
): Promise<PageResponse<TradeHistoryResponse>> => {
  const { data } =
    await api.get<PageResponse<TradeHistoryResponse>>(
      `/api/users/${userId}/history/purchase`,
      { params },
    );
  return data;
};

/**
 * 사용자 판매 내역 조회
 * GET /api/users/{userId}/history/sales
 */
export const getUserSalesHistoryApi = async (
  userId: number,
  params?: {
    status?: string;
    page?: number;
  },
): Promise<PageResponse<TradeHistoryResponse>> => {
  const { data } =
    await api.get<PageResponse<TradeHistoryResponse>>(
      `/api/users/${userId}/history/sales`,
      { params },
    );
  return data;
};
