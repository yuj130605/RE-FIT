import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { ClothesDetailResponse } from '@/types/clothes';

type Product = ClothesDetailResponse;

interface ProductState {
  items: Product[];
  selectedProduct: Product | null;
  loading: boolean;
  error: string | null;
  filters: {
    category?: string;
    styles?: string[];
    priceRange?: { min: number; max: number };
    isBidding?: boolean;
  };
}

const initialState: ProductState = {
  items: [],
  selectedProduct: null,
  loading: false,
  error: null,
  filters: {},
};

// Async thunks
export const fetchProducts = createAsyncThunk<Product[]>(
  'product/fetchProducts',
  async () => {
    // API 호출 로직
    const response = await fetch('/api/products');
    return response.json();
  }
);

export const fetchProductById = createAsyncThunk<Product, string>(
  'product/fetchProductById',
  async (productId) => {
    const response = await fetch(`/api/products/${productId}`);
    return response.json();
  }
);

const productSlice = createSlice({
  name: 'product',
  initialState,
  reducers: {
    setProducts: (state, action: PayloadAction<Product[]>) => {
      state.items = action.payload;
    },
    setSelectedProduct: (state, action: PayloadAction<Product | null>) => {
      state.selectedProduct = action.payload;
    },
    setFilters: (state, action: PayloadAction<ProductState['filters']>) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    clearFilters: (state) => {
      state.filters = {};
    },
  },
  extraReducers: (builder) => {
    // Fetch all products
    builder.addCase(fetchProducts.pending, (state) => {
      state.loading = true;
      state.error = null;
    });
    builder.addCase(fetchProducts.fulfilled, (state, action) => {
      state.loading = false;
      state.items = action.payload;
    });
    builder.addCase(fetchProducts.rejected, (state, action) => {
      state.loading = false;
      state.error = action.error.message || '상품을 불러오는데 실패했습니다';
    });

    // Fetch product by ID
    builder.addCase(fetchProductById.pending, (state) => {
      state.loading = true;
      state.error = null;
    });
    builder.addCase(fetchProductById.fulfilled, (state, action) => {
      state.loading = false;
      state.selectedProduct = action.payload;
    });
    builder.addCase(fetchProductById.rejected, (state, action) => {
      state.loading = false;
      state.error = action.error.message || '상품 상세 정보를 불러오는데 실패했습니다';
    });
  },
});

export const { setProducts, setSelectedProduct, setFilters, clearFilters } = productSlice.actions;
export default productSlice.reducer;
