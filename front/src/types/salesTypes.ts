// src/types/sales.ts

export type SaleType = "FIXED" | "AUCTION";

export interface Post {
  postId: number;            // 매물 ID (PK)

  clothesId: number;         // 판매 대상 옷 ID
  sellerId: number;          // 판매자 ID

  saleType: SaleType;        // 판매 방식 (FIXED / AUCTION)

  price: number;             // 즉시 구매가 (FIXED 기준)
  description?: string;      // 매물 설명

  wishlistCount: number;     // 관심 등록 수

  // 경매 전용 필드 (saleType === "AUCTION")
  currentBid?: number;       // 현재 최고 입찰가
  minimumBid?: number;       // 최소 입찰가
  bidCount?: number;         // 입찰 횟수
  auctionEndAt?: string;     // 경매 종료 시각 (ISO string)

  createdAt: string;         // 매물 등록 시각
}
