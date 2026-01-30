import { api } from "@/api/axios";
import type {
  StyleOrBodyTypeResponse,
  CategoryResponse,
} from "@/types/metadata";

/**
 * 체형 목록 조회
 * GET /api/metadata/body-types
 */
export const getBodyTypesApi = async (): Promise<
  StyleOrBodyTypeResponse[]
> => {
  const { data } =
    await api.get<StyleOrBodyTypeResponse[]>(
      "/api/metadata/body-types",
    );
  return data;
};

/**
 * 스타일 목록 조회
 * GET /api/metadata/styles
 */
export const getStylesApi = async (): Promise<
  StyleOrBodyTypeResponse[]
> => {
  const { data } =
    await api.get<StyleOrBodyTypeResponse[]>(
      "/api/metadata/styles",
    );
  return data;
};

/**
 * 카테고리 목록 조회
 * GET /api/metadata/categories
 */
export const getCategoriesApi = async (): Promise<
  CategoryResponse[]
> => {
  const { data } =
    await api.get<CategoryResponse[]>(
      "/api/metadata/categories",
    );
  return data;
};
