import { api } from "@/api/axios";
import type {
  PurchaseRequestCreateDto,
  PurchaseRequestAcceptDto,
  PurchaseRequestDto,
} from "@/types/purchaseRequest";
import type { PageResponse } from "@/types/common";

/**
 * 구매 요청 생성
 * POST /api/purchase-requests/{clothesId}
 */
export const createPurchaseRequestApi = async (
  clothesId: number,
  payload: PurchaseRequestCreateDto,
): Promise<void> => {
  await api.post(
    `/api/purchase-requests/${clothesId}`,
    payload,
  );
};

/**
 * 의류 소유자가 받은 구매 요청 목록 조회
 * GET /api/purchase-requests/{clothesId}
 */
export const getReceivedPurchaseRequestsApi = async (
  clothesId: number,
  params?: {
    page?: number; // 1부터 시작
    size?: number;
  },
): Promise<PageResponse<PurchaseRequestDto>> => {
  const { data } =
    await api.get<PageResponse<PurchaseRequestDto>>(
      `/api/purchase-requests/${clothesId}`,
      { params },
    );
  return data;
};

/**
 * 구매 요청 수락 (경매 시작)
 * POST /api/purchase-requests/{requestId}/accept/auction
 */
export const acceptPurchaseRequestAsAuctionApi = async (
  requestId: number,
  payload: PurchaseRequestAcceptDto,
): Promise<void> => {
  await api.post(
    `/api/purchase-requests/${requestId}/accept/auction`,
    payload,
  );
};

/**
 * 구매 요청 수락 (즉시 거래)
 * POST /api/purchase-requests/{requestId}/accept/fixed
 */
export const acceptPurchaseRequestAsFixedApi = async (
  requestId: number,
): Promise<void> => {
  await api.post(
    `/api/purchase-requests/${requestId}/accept/fixed`,
  );
};

/**
 * 구매 요청 삭제 (거절 또는 취소)
 * DELETE /api/purchase-requests/{requestId}
 */
export const deletePurchaseRequestApi = async (
  requestId: number,
): Promise<void> => {
  await api.delete(
    `/api/purchase-requests/${requestId}`,
  );
};
