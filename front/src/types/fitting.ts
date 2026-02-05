export interface FittingRequest {
  clothesIds: number[];
}

// 기존 동기 응답 (deprecated)
export interface FittingResponse {
  resultImageUrl: string;
}

// 피팅 작업에 사용된 옷 ID (상세 정보는 /api/clothes/{clothesId}로 조회)
export interface FittingJobClothesResponse {
  clothesId: number;
}

// 피팅 작업 상태
export type FittingJobStatus = "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";

// 비동기 피팅 작업 응답
export interface FittingJobResponse {
  jobId: number;
  status: FittingJobStatus;
  resultImageUrl: string | null;
  errorMessage: string | null;
  clothes: FittingJobClothesResponse[];
}


export type FittingPart = 'outer' | 'top' | 'bottom' | 'onepiece' | 'shoes' | 'bag' | 'acc';

export interface FittingProduct {
  id: number;
  name?: string;
  imageUrl: string;
  price?: number;
  categoryName?: string;
}
