// src/types/clothes.ts
// import type { ClothesImage } from "./image";

export interface Clothes {
  clothesId: number;
  productName: string;
  categoryId: number;
  size: string;
  purchasePrice: number;
  purchasedAt: string; // ISO
  imageUrl: string;
  // images: ClothesImage[]; // 추가 이미지들
  images: String;
  wishlistCount: number;
  isPrivate: boolean;
  createdAt: string;
}