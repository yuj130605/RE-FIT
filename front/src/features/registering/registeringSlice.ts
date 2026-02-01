import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";
import type { ClothesRegistRequest } from "@/types/clothes";

interface RegisteringState {
  pending: ClothesRegistRequest[];
}

const initialState: RegisteringState = {
  pending: [],
};

const registeringSlice = createSlice({
  name: "registering",
  initialState,
  reducers: {
    addPendingItem: (state, action: PayloadAction<ClothesRegistRequest>) => {
      state.pending.push(action.payload);
    },
    setPendingItems: (state, action: PayloadAction<ClothesRegistRequest[]>) => {
      state.pending = action.payload;
    },
    clearPendingItems: (state) => {
      state.pending = [];
    },
    removePendingAtIndex: (state, action: PayloadAction<number>) => {
      state.pending.splice(action.payload, 1);
    }
  },
});

export const { addPendingItem, clearPendingItems, setPendingItems, removePendingAtIndex } = registeringSlice.actions;
export default registeringSlice.reducer;
