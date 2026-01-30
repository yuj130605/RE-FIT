// src/types/wishlist.ts

export interface Wishlist {
  wishlistId: number
  clothesId: number
}


// 근데 실제로는 이걸 더 많이 쓸듯. 위는 소통용, 이건 실 UI 확인용
export interface WishlistStatus {
  isWishlisted: boolean
  wishlistCount: number
}