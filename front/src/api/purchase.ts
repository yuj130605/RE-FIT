import { api } from "@/api/axios";
import type { PageResponse } from "@/types/common";
import type {
  PurchaseOfferResponse,
  PurchaseRequestCreateDto,
  PurchaseRequestAcceptDto,
} from "@/types/purchase";

/**
 * 구매 요청 생성(),
 * POST /api/purchase-requests/{clothesId}
 */
export const createPurchaseRequestApi = async (
  clothesId: number,
  payload: PurchaseRequestCreateDto
): Promise<void> => {
  await api.post(`/purchase-requests/${clothesId}`, payload);
};

/**
 * 의류 소유자가 받은 구매 요청 목록 조회
 * GET /api/purchase-requests/{clothesId}
 */
export const getReceivedRequestsApi = async (
  clothesId: number,
  params?: {
    page?: number;
    size?: number;
  }
): Promise<PageResponse<PurchaseOfferResponse>> => {
  const { data } = await api.get<PageResponse<PurchaseOfferResponse>>(
    `/purchase-requests/${clothesId}`,
    {
      params: {
        page: params?.page ?? 1,
        size: params?.size ?? 10,
      },
    }
  );
  return data;
};

/**
 * 사용자가 받은 모든 구매 요청 목록 조회
 * GET /api/purchase-requests/received
 */
export const getReceivedRequestsAllApi = async (
  params?: {
    page?: number;
    size?: number;
  }
): Promise<PageResponse<PurchaseOfferResponse>> => {
  const { data } = await api.get<PageResponse<PurchaseOfferResponse>>(
    `/purchase-requests/received`,
    {
      params: {
        page: params?.page ?? 1,
        size: params?.size ?? 10,
      },
    }
  );
  return data;
};

/**
 * 사용자가 보낸 모든 구매 요청 목록 조회
 * GET /api/purchase-requests/sent
 */
export const getSentRequestsApi = async (
  params?: {
    page?: number;
    size?: number;
  }
): Promise<PageResponse<PurchaseOfferResponse>> => {
  const { data } = await api.get<PageResponse<PurchaseOfferResponse>>(
    `/purchase-requests/sent`,
    {
      params: {
        page: params?.page ?? 1,
        size: params?.size ?? 10,
      },
    }
  );
  return data;
};

/**
 * 구매 요청 수락 (경매 시작)
 * POST /api/purchase-requests/{requestId}/accept/auction
 */
export const acceptPurchaseRequestAsAuctionApi = async (
  requestId: number,
  payload: PurchaseRequestAcceptDto
): Promise<void> => {
  await api.post(
    `/purchase-requests/${requestId}/accept/auction`,
    payload
  );
};

/**
 * 구매 요청 수락 (즉시 거래)
 * POST /api/purchase-requests/{requestId}/accept/fixed
 */
export const acceptPurchaseRequestAsFixedApi = async (
  requestId: number,
): Promise<{ roomId: number }> => {
  const { data } = await api.post<{ roomId: number }>(`/purchase-requests/${requestId}/accept/fixed`);
  return data;
};

/**
 * 구매 요청 삭제 (거절 또는 취소)
 * DELETE /api/purchase-requests/{requestId}
 */
export const deletePurchaseRequestApi = async (
  requestId: number,
): Promise<void> => {
  await api.delete(`/purchase-requests/${requestId}`);
};
