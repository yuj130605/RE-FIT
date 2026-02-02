export interface PurchaseRequestDto {
  requestId: number;
  offererId: number;
  offererNickname: string;
  offerPrice: number;
  clothesId: number;
  clothesImageUrl: string;
  createdAt?: string;
  message?: string;
}

export interface PurchaseRequestCreateDto {
  offerPrice: number;
}

export interface PurchaseRequestAcceptDto {
  auction: boolean;
  auctionEndAt?: string; // ISO 8601 format
}
