import { api } from "@/api/axios";

/**
 * 판매자 거래 확정
 * POST /api/trades/{tradeId}/seller/confirm
 */
export const confirmTradeBySellerApi = async (
  tradeId: number,
): Promise<void> => {
  await api.post(
    `/api/trades/${tradeId}/seller/confirm`,
  );
};

/**
 * 구매자 거래 확정
 * POST /api/trades/{tradeId}/buyer/confirm
 */
export const confirmTradeByBuyerApi = async (
  tradeId: number,
): Promise<void> => {
  await api.post(
    `/api/trades/${tradeId}/buyer/confirm`,
  );
};

/**
 * 거래 취소
 * POST /api/trades/{tradeId}/cancel
 */
export const cancelTradeApi = async (
  tradeId: number,
): Promise<void> => {
  await api.post(
    `/api/trades/${tradeId}/cancel`,
  );
};
