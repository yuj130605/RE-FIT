export type TradeType = "FIXED" | "AUCTION";
export type TradeStatus = "TRADING" | "CONFIRMED" | "CANCELED";

export interface Trade {
  tradeId: number;            // 거래 ID (PK)

  sellerId?: number;          // 판매자 ID (nullable)
  buyerId?: number;           // 구매자 ID (nullable)

  sellerConfirm: boolean;     // 판매자 확정 여부
  buyerConfirm: boolean;      // 구매자 확정 여부

  price: number;              // 거래 가격
  tradeType: TradeType;       // 거래 유형 (고정가 / 경매)
  status: TradeStatus;        // 거래 상태

  tradeConfirmedAt?: string;  // 거래 확정 시각 (ISO string)

  imageUrl: string;           // 상품 이미지
  productName: string;        // 상품명
  size: string;               // 사이즈
}
