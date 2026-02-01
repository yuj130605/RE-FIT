// 입찰 요청
export interface BidRequestDto {
  bidPrice: number;
}

// 입찰 응답 DTO
export interface BidDto {
  bidId: number;
  bidderId: number;
  bidderNickname: string;
  bidPrice: number;
  createdAt: string;
}

// 공통 페이지 응답
export interface PageResponse<T> {
  items: T[];
  currentPage: number;
  itemLimit: number;
  totalItems: number;
  totalPages: number;
}
