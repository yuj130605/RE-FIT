export interface StyleOrBodyTypeResponse {
  id: number;
  name: string;
}

export interface CategoryResponse {
  id: number;
  name: string;
  children?: CategoryResponse[];
}
