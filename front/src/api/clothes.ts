import { api } from "@/api/axios";
import type {
  ClothesRegistListRequest,
  ClothesAndSalesInfoUpdateRequest,
  ClothesDetailResponse,
  SalesInfoCreateRequest,
  SalesInfoUpdateRequest,
  MyClothes,
  PublicClothes,
  UsedSnapResponse,
} from "@/types/clothes";

import type { PageResponse } from "@/types/common";


/**
 * 옷 등록
 * POST /api/clothes
 */
export const registClothesApi = async (
  payload: ClothesRegistListRequest,
): Promise<void> => {
  const formData = new FormData();

  payload.request.forEach((item, index) => {
    formData.append(`request[${index}].categoryId`, String(item.categoryId));
    if (item.productName)
      formData.append(`request[${index}].productName`, item.productName);
    if (item.purchasedPrice !== undefined && item.purchasedPrice !== null)
      formData.append(`request[${index}].purchasedPrice`, String(item.purchasedPrice));
    if (item.purchasedAt)
      formData.append(`request[${index}].purchasedAt`, item.purchasedAt);
    if (item.size)
      formData.append(`request[${index}].size`, item.size);
    if (item.isPrivate !== undefined)
      formData.append(`request[${index}].isPrivate`, item.isPrivate ? "true" : "false");

    if (item.styleId && item.styleId.length > 0) {
      item.styleId.forEach((sid, sIndex) => {
        formData.append(`request[${index}].styleId[${sIndex}]`, String(sid));
      });
    }
    if (item.price !== undefined && item.price !== null)
      formData.append(`request[${index}].price`, String(item.price));
    if (item.description)
      formData.append(`request[${index}].description`, item.description);

    formData.append(`request[${index}].image`, item.image, item.image.name);
  });

  await api.post("/clothes", formData);
};

/**
 * 옷 상세 조회
 * GET /api/clothes/{clothesId}
 */
export const getClothesDetailApi = async (
  clothesId: number,
): Promise<ClothesDetailResponse> => {
  const { data } = await api.get<ClothesDetailResponse>(
    `/clothes/${clothesId}`,
  );
  return data;
};

/**
 * 옷 정보 수정
 * PUT /api/clothes/{clothesId}
 */
export const updateClothesApi = async (
  clothesId: number,
  payload: ClothesAndSalesInfoUpdateRequest,
): Promise<void> => {
  const formData = new FormData();

  if (payload.categoryId)
    formData.append("categoryId", String(payload.categoryId));
  if (payload.productName)
    formData.append("productName", payload.productName);
  if (payload.purchasePrice)
    formData.append("purchasePrice", String(payload.purchasePrice));
  if (payload.size)
    formData.append("size", payload.size);
  if (payload.purchasedAt)
    formData.append("purchasedAt", payload.purchasedAt);
  if (payload.salesPrice)
    formData.append("price", String(payload.salesPrice));
  if (payload.salesDescription)
    formData.append("description", payload.salesDescription);
  if (payload.image)
    formData.append("image", payload.image);

  if (payload.styleId && payload.styleId.length > 0) {
    payload.styleId.forEach((sid) => {
      formData.append("styleId", String(sid));
    });
  }

  await api.put(`/clothes/${clothesId}`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
};

/**
 * 판매 정보 생성/수정 (Upsert)
 * PATCH /api/clothes/{clothesId}/sales-info
 */
export const patchSalesInfoApi = async (
  clothesId: number,
  payload: SalesInfoUpdateRequest,
): Promise<void> => {
  await api.patch(`/clothes/${clothesId}/sales-info`, payload);
};

/**
 * 내 옷 목록 조회
 * GET /api/clothes
 */
// Helper to serialize params like Spring Boot expects (repeat keys for arrays, no brackets)
const serializeParams = (params: Record<string, any>) => {
  const searchParams = new URLSearchParams();
  Object.keys(params).forEach(key => {
    const value = params[key];
    if (value === undefined || value === null) return;
    if (Array.isArray(value)) {
      value.forEach(v => searchParams.append(key, String(v)));
    } else {
      searchParams.append(key, String(value));
    }
  });
  return searchParams.toString();
};

/**
 * 내 옷 목록 조회
 * GET /api/clothes
 */
export const getMyClothesApi = async (
  userId: number,
  params?: {
    category?: number[];
    page?: number;
    size?: number;
  },
): Promise<PageResponse<MyClothes.Item>> => {
  const { data } = await api.get<PageResponse<MyClothes.Item>>(
    `/clothes/user/${userId}`,
    {
      params: {
        category: params?.category,
        page: (params?.page ?? 0) + 1, // Backend expects 1-based index
        size: params?.size ?? 10,
      },
      paramsSerializer: serializeParams
    },
  );
  return data;
};

/**
 * 공개 옷 목록 조회
 * GET /api/clothes/search
 */
export const searchPublicClothesApi = async (
  params?: {
    keyword?: string;
    majorCategory?: number;
    subCategory?: number;
    styleIds?: number[];
    minPrice?: number;
    maxPrice?: number;
    isOwner?: boolean;
    page?: number;
    limit?: number;
    sort?: string;
    priceBasis?: string; // PRICE | BID
    priceOrder?: string; // ASC | DESC
  },
): Promise<PageResponse<PublicClothes.Item>> => {
  const { data } = await api.get<
    PageResponse<PublicClothes.Item>
  >("/clothes/search", {
    params: {
      ...params,
      page: (params?.page ?? 0) + 1, // Backend expects 1-based index
      limit: params?.limit ?? 20,
      sort: params?.sort,
      priceBasis: params?.priceBasis,
      priceOrder: params?.priceOrder,
    },
    paramsSerializer: serializeParams
  });
  return data;
};

/**
 * 공개 여부 토글
 * PATCH /api/clothes/{clothesId}/toggle-visibility
 */
export const toggleClothesVisibilityApi = async (
  clothesId: number,
): Promise<void> => {
  await api.patch(`/clothes/${clothesId}/toggle-visibility`);
};

/**
 * 옷 삭제
 * DELETE /api/clothes/{clothesId}
 */
export const deleteClothesApi = async (
  clothesId: number,
): Promise<void> => {
  await api.delete(`/clothes/${clothesId}`);
};

/**
 * 옷 이미지 추가
 * POST /api/clothes/add-image
 */
export const addClothesImagesApi = async (
  clothesId: number,
  images: File[],
): Promise<void> => {
  const formData = new FormData();
  formData.append("clothesId", String(clothesId));
  images.forEach((img) => formData.append("images", img));

  await api.post("/clothes/add-image", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
};

/**
 * 추가된 이미지 삭제
 * DELETE /api/clothes/{clothesId}/images/{imageId}
 */
export const deleteAddedImageApi = async (
  clothesId: number,
  imageId: number,
): Promise<void> => {
  await api.delete(
    `/clothes/${clothesId}/images/${imageId}`,
  );
};

/**
 * 메인 이미지로 지정
 * PATCH /api/clothes/{clothesId}/images/{imageId}/make-main
 */
export const makeMainImageApi = async (
  clothesId: number,
  imageId: number,
): Promise<void> => {
  await api.patch(
    `/clothes/${clothesId}/images/${imageId}/make-main`,
  );
};

/**
 * 판매 정보 생성
 * POST /api/clothes/{clothesId}/sales-info
 */
export const createSalesInfoApi = async (
  clothesId: number,
  payload: SalesInfoCreateRequest,
): Promise<void> => {
  await api.post(`/clothes/${clothesId}/sales-info`, payload);
};

// /**
//  * 판매 정보 수정
//  * PUT /api/clothes/sale-info/{salesInfoId}
//  */
// export const updateSalesInfoApi = async (
//   salesInfoId: number,
//   payload: SalesInfoUpdateRequest,
// ): Promise<void> => {
//   await api.put(`/clothes/sale-info/${salesInfoId}`, payload);
// };

/**
 * 스냅 기반 중고 의류 추천 조회
 * GET /api/used/{snapId}
 */
export const getUsedSnapItemsApi = async (
  snapId: number,
): Promise<UsedSnapResponse> => {
  const { data } = await api.get<UsedSnapResponse>(
    `/used/${snapId}`,
  );
  return data;
};