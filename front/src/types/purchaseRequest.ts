export interface PurchaseRequestCreateDto {
  price: number;
  message?: string;
}

export interface PurchaseRequestAcceptDto {
  auctionEndAt: string; // ISO string
}

export interface PurchaseRequestDto {
  requestId: number;
  clothesId: number;
  requesterId: number;
  price: number;
  message?: string;
  status: string; // REQUESTED / ACCEPTED / REJECTED 등
  createdAt: string;
}
