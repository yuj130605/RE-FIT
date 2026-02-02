export type PurchaseOfferResponse = PurchaseRequestDto;

export interface PurchaseRequestDto {
  requestId: number;
  offererId: number;
  offererNickname: string;
  offerPrice: number;
  clothesId: number;
  clothesImageUrl: string;
  receiverNickname: string;
  message?: string;
  createdAt?: string;
}

export interface PurchaseRequestCreateDto {
  offerPrice: number;
  message?: string;
}

export interface PurchaseRequestAcceptDto {
  auction?: boolean;
  auctionEndAt: string; // ISO 8601 format
}
