import { api } from "@/api/axios";
import type {
  WishlistResponse,
  WishlistItemResponse,
} from "@/types/wishlist.ts";
import type { PageResponse } from "@/types/common.ts";

/**
 * 관심 매물 등록
 * POST /api/wishlists/{clothesId}
 */
export const addWishlistApi = async (
  clothesId: number,
): Promise<WishlistResponse> => {
  const { data } = await api.post<WishlistResponse>(
    `/api/wishlists/${clothesId}`,
  );
  return data;
};

/**
 * 관심 매물 취소
 * DELETE /api/wishlists/{clothesId}
 */
export const removeWishlistApi = async (
  clothesId: number,
): Promise<WishlistResponse> => {
  const { data } = await api.delete<WishlistResponse>(
    `/api/wishlists/${clothesId}`,
  );
  return data;
};

/**
 * 관심 매물 목록 조회
 * GET /api/wishlists
 */
export const getWishlistApi = async (params: {
  type?: string; // HAT | TOP | BOTTOM | SHOES
  page?: number; // 1부터 시작
  size?: number;
}): Promise<PageResponse<WishlistItemResponse>> => {
  const { data } =
    await api.get<PageResponse<WishlistItemResponse>>(
      "/api/wishlists",
      { params },
    );
  return data;
};
