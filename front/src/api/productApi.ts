import { api } from '@/api/axios';
import type { Product } from '@/app/data/mockProducts';

export const getProducts = async (params?: {
  category?: string;
  styles?: string[];
  isBidding?: boolean;
}): Promise<Product[]> => {
  const queryParams = new URLSearchParams();
  
  if (params?.category) queryParams.append('category', params.category);
  if (params?.styles) params.styles.forEach(style => queryParams.append('styles', style));
  if (params?.isBidding !== undefined) queryParams.append('is_bidding', String(params.isBidding ? 1 : 0));
  
  const query = queryParams.toString();
  const { data } = await api.get<Product[]>(`/products${query ? `?${query}` : ''}`);
  return data;
};

export const getProductById = async (id: string): Promise<Product> => {
  const { data } = await api.get<Product>(`/products/${id}`);
  return data;
};

export const createProduct = async (product: Partial<Product>): Promise<Product> => {
  const { data } = await api.post<Product>('/products', product);
  return data;
};

export const updateProduct = async (id: string, product: Partial<Product>): Promise<Product> => {
  const { data } = await api.patch<Product>(`/products/${id}`, product);
  return data;
};

export const deleteProduct = async (id: string): Promise<void> => {
  await api.delete<void>(`/products/${id}`);
};

export const placeBid = async (productId: string, bidAmount: number): Promise<void> => {
  await api.post<void>(`/products/${productId}/bid`, { amount: bidAmount });
};

export const toggleWishlist = async (productId: string): Promise<{ wishlisted: boolean }> => {
  const { data } = await api.post<{ wishlisted: boolean }>(`/products/${productId}/wishlist`);
  return data;
};

export interface CategorySubItem {
  id: number;
  name: string;
}

export interface CategoryItem {
  id: number;
  name: string;
  subcategories: CategorySubItem[];
}

export const getCategories = async (): Promise<CategoryItem[]> => {
  const { data } = await api.get<CategoryItem[]>('/metadata/categories');
  return data;
};