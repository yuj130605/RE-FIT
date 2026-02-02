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
    "/fittings/simulate",
    payload,
    { timeout: 0 } // Wait indefinitely for AI response
  );
  return data;
};
