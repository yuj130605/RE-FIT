export interface WishlistResponse {
  clothesId: number;
  wished: boolean;
}

export interface WishlistItemResponse {
  clothesId: number;
  name: string;
  price: number;
  imageUrl: string;
  type: string;
}
