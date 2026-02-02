import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export interface FittingItem {
    id: string;
    name: string;
    price: number;
    imageUrl: string;
    categoryId: number; // e.g. 1=Bag, 2=Pants...
}

interface FittingState {
    pinnedItems: FittingItem[]; // List of currently pinned items for fitting
}

const initialState: FittingState = {
    pinnedItems: [],
};

const fittingSlice = createSlice({
    name: 'fitting',
    initialState,
    reducers: {
        togglePinItem: (state, action: PayloadAction<FittingItem>) => {
            const idx = state.pinnedItems.findIndex(item => item.id === action.payload.id);
            if (idx >= 0) {
                state.pinnedItems.splice(idx, 1);
            } else {
                state.pinnedItems.push(action.payload);
            }
        },
        clearPins: (state) => {
            state.pinnedItems = [];
        }
    },
});

export const { togglePinItem, clearPins } = fittingSlice.actions;
export default fittingSlice.reducer;
