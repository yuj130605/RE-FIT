export interface PageResponse<T> {
  items: T[];
  currentPage: number;
  itemLimit: number;
  totalItems: number;
  totalPages: number;
  // hasNext is not in backend PageResponse, removing or making optional if used for logic
  hasNext?: boolean;
}
