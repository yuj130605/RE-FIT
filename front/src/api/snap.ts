import { api } from "@/api/axios";
import type {
  SnapListResponseDto,
  OutfitDiscoverResponseDto,
} from "@/types/snap";

/**
 * 유사 무신사 스냅 목록 조회
 * GET /api/snaps/{clothesId}
 */
export const getSnapsByClothesApi = async (
  clothesId: number,
): Promise<SnapListResponseDto> => {
  const { data } = await api.get<SnapListResponseDto>(
    `/api/snaps/${clothesId}`,
  );
  return data;
};

/**
 * 코디 발견 (공개 유저 상품 기반 스냅 코디)
 * GET /api/snaps/outfits/discover
 */
export const discoverOutfitsApi = async (
  limit?: number,
): Promise<OutfitDiscoverResponseDto> => {
  const { data } =
    await api.get<OutfitDiscoverResponseDto>(
      "/api/snaps/outfits/discover",
      {
        params: { limit },
      },
    );
  return data;
};
