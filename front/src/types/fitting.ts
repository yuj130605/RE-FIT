export interface FittingRequest {
  clothesIds: number[];
}

// 기존 동기 응답 (deprecated)
export interface FittingResponse {
  resultImageUrl: string;
}

// 피팅 작업에 사용된 옷 정보
export interface FittingJobClothesResponse {
  clothesId: number;
  category: string | null;
  imageUrl: string;
  productName: string | null;
  size: string | null;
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

