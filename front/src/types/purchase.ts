export interface PurchaseRequestDto {
  requestId: number;
  offererId: number;
  offererNickname: string;
  offerPrice: number;
}

export interface PurchaseRequestCreateDto {
  offerPrice: number;
}

export interface PurchaseRequestAcceptDto {
  auction: boolean;
  auctionEndAt?: string; // ISO 8601 format
}
