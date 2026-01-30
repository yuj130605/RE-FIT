import { api } from "@/api/axios";
import type { BidRequestDto, BidDto, PageResponse } from "@/types/auction.ts";

/**
 * 입찰하기
 * POST /api/auctions/{clothesId}/bid
 */
export const placeBidApi = async (
  clothesId: number,
  payload: BidRequestDto,
): Promise<void> => {
  await api.post(`/api/auctions/${clothesId}/bid`, payload);
};

/**
 * 입찰 내역 조회 (의류 소유자용)
 * GET /api/auctions/{clothesId}/bid
 */
export const getBidHistoryApi = async (
  clothesId: number,
  params?: {
    page?: number;       // 기본 1
    size?: number;       // 기본 10
    sort?: string;       // 기본 createdAt
    direction?: "ASC" | "DESC"; // 기본 DESC
  },
): Promise<PageResponse<BidDto>> => {
  const { data } = await api.get<PageResponse<BidDto>>(
    `/api/auctions/${clothesId}/bid`,
    {
      params: {
        page: params?.page ?? 1,
        size: params?.size ?? 10,
        sort: params?.sort ?? "createdAt",
        direction: params?.direction ?? "DESC",
      },
    },
  );

  return data;
};
