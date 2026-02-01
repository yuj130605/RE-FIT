export interface TradeHistoryResponse {
  tradeId: number;
  clothesId: number;
  productName: string;
  price: number;
  imageUrl: string;
  status: "TRADING" | "CONFIRMED" | "CANCELED";
  createdAt: string;
  counterpartNickname: string;
  tradeConfirmedAt: string | null;
  sellerConfirmed: boolean;
  buyerConfirmed: boolean;
}