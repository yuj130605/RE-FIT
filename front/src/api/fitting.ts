import { api } from "@/api/axios";
import type {
  FittingRequest,
  FittingResponse,
} from "@/types/fitting.ts";

/**
 * 가상 피팅 시뮬레이션
 * POST /api/fittings/simulate
 */
export const simulateFittingApi = async (
  payload: FittingRequest,
): Promise<FittingResponse> => {
  const { data } = await api.post<FittingResponse>(
    "/api/fittings/simulate",
    payload,
  );
  return data;
};
