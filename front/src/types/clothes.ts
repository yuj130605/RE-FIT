// 옷 등록
export interface ClothesRegistRequest {
  categoryId: number;
  image: File;
  productName?: string;
  purchasedPrice?: number;
  styleId?: number[];
  size?: string;
  purchasedAt?: string;
  price?: number; // 판매 희망 가격
  description?: string; // 판매 설명
  isPrivate?: boolean; // 공개: false, 비공개: true
}

// 옷 등록 리스트
export interface ClothesRegistListRequest {
  request: ClothesRegistRequest[];
}

// 내 옷 목록 조회
export namespace MyClothes {
  export interface Item {
    clothesId: number;
    imageUrl: string;
    category: {
      majorCategory: string;
      subCategory: string;
    } | null;
    size?: string;
    productName?: string;
    style?: string[] | null;
    purchasePrice?: number | null;
    purchasedAt?: string | null;

    // JSON property name from backend: is_private
    isPrivate?: number;
  }
}

// 공개 옷 목록 조회
export namespace PublicClothes {
  export interface Item {
    clothesId: number;
    imageUrl: string;
    price?: number;
    likeCount: number;
    isOwner: boolean;
    productName?: string;
    currentBid?: number;
    minimumBid?: number;
    bidCount?: number;
    auctionEndAt?: string;
    isBidding?: number;
    is_bidding?: number;
    createdAt?: string;
    isTrading?: boolean;
  }
}

// 옷 상세 조회
export interface AddedImage {
  imageId: number;
  imageUrl: string;
}

export interface ClothesDetailResponse {
  thumbnail: string;
  images: AddedImage[] | null;
  productName: string;
  majorCategory: string;
  subCategory: string;
  size: string;
  purchasePrice?: number;
  purchasedAt?: string;
  wishlistCount: number;
  isPrivate: number; // 0 or 1
  createdAt: string;
  styles: string[] | null;

  // SalesInfo fields (Null if not for sale/set)
  price?: number;
  description?: string;
  currentBid?: number;
  minimumBid?: number;
  bidCount?: number;
  bidderCount?: number;
  auctionEndAt?: string;
  isBidding: number; // 0 or 1
  is_bidding?: number; // Backend mapped property name
  isHighestBidder?: boolean;
  isOwner?: boolean;
  ownerId?: number;
  isTrading?: boolean;
  isDeletable?: boolean;
}

// 옷 정보 수정
// export interface ClothesUpdateRequest {
//   categoryId?: number;
//   productName?: string;
//   purchasePrice?: number;
//   purchasedAt?: string;
//   price?: number;
//   description?: string;
//   image?: File;
//   styleId?: number[];
//   size?: string;
// }

// 판매 정보 생성
export interface SalesInfoCreateRequest {
  saleType: "FIXED" | "AUCTION";
  price: number;
  minimumBid?: number;
  auctionEndAt?: string;
}

// 판매 정보 수정
export interface SalesInfoUpdateRequest {
  price?: number;
  minimumBid?: number;
  auctionEndAt?: string;
}

// 옷 정보 수정
export interface ClothesAndSalesInfoUpdateRequest {
  categoryId?: number;
  productName?: string;
  purchasePrice?: number;
  purchasedAt?: string;
  salesPrice?: number;
  salesDescription?: string;
  image?: File;
  styleId?: number[];
  size?: string;
}


// 옷 이미지 추가 요청
export interface ClothesAddImageRequest {
  clothesId: number;
  images: File[];
}

// 중고 스냅 응답
export interface UsedSnapResponse {
  snapId: number;
  items: UsedSnapItemDto[];
}

// 중고 스냅 아이템 DTO
export interface UsedSnapItemDto {
  usedItemId: number;
  title: string;
  price: number;
  imageUrl: string;

  // 선택
  brand?: string;
  // NEW / GOOD / USED 같은 거
  condition?: string;
}