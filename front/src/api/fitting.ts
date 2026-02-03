import { api } from "@/api/axios";
import type {
  FittingRequest,
  FittingResponse,
  FittingJobResponse,
} from "@/types/fitting.ts";

// ============================================================
// 비동기 피팅 API (권장)
// ============================================================

/**
 * 피팅 작업 생성
 * POST /api/fittings/jobs
 */
export const createFittingJobApi = async (
  payload: FittingRequest
): Promise<FittingJobResponse> => {
  const { data } = await api.post<FittingJobResponse>("/fittings/jobs", payload);
  return data;
};

/**
 * 피팅 작업 상태 조회
 * GET /api/fittings/jobs/{jobId}
 */
export const getFittingJobStatusApi = async (
  jobId: number
): Promise<FittingJobResponse> => {
  const { data } = await api.get<FittingJobResponse>(`/fittings/jobs/${jobId}`);
  return data;
};

/**
 * 피팅 이력 조회
 * GET /api/fittings/jobs
 */
export const getFittingHistoryApi = async (): Promise<FittingJobResponse[]> => {
  const { data } = await api.get<FittingJobResponse[]>("/fittings/jobs");
  return data;
};

/**
 * 진행 중인 작업 조회
 * GET /api/fittings/jobs/active
 * 페이지 재진입 시 진행 중인 작업이 있는지 확인
 */
export const getActiveFittingJobApi = async (): Promise<FittingJobResponse | null> => {
  const response = await api.get<FittingJobResponse>("/fittings/jobs/active");
  if (response.status === 204) {
    return null;
  }
  return response.data;
};

// ============================================================
// 기존 동기 API (deprecated)
// ============================================================

/**
 * @deprecated 비동기 API 사용 권장: createFittingJobApi + getFittingJobStatusApi
 */
export const simulateFittingApi = async (
  payload: FittingRequest
): Promise<FittingResponse> => {
  const { data } = await api.post<FittingResponse>(
    "/fittings/simulate",
    payload,
    { timeout: 0 } // Wait indefinitely for AI response
  );
  return data;
};
