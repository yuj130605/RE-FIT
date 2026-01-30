export interface SnapListResponseDto {
  clothesId: number;
  snaps: SnapItemDto[];
}

export interface SnapItemDto {
  snapId: number;
  imageUrl: string;
  userId: number;
  nickname: string;
}

export interface OutfitDiscoverResponseDto {
  outfits: OutfitItemDto[];
}

export interface OutfitItemDto {
  snapId: number;
  imageUrl: string;
  topClothesId: number;
  bottomClothesId: number;
}
