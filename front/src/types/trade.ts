export interface TradeHistoryResponse {
  tradeId: number;
  clothesId: number;
  productName: string;
  price: number;
  imageUrl: string;
  status: "TRADING" | "COMPLETED" | "CANCELLED";
  createdAt: string;
  counterpartName: string; // buyerName or sellerName
  sellerConfirmed: boolean;
  buyerConfirmed: boolean;
}