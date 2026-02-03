import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";
import type { AuthState } from "./authTypes.ts";

const initialState: AuthState = {
  isAuthenticated: false, 
  userId: null,           
  nickname: null,         
  isOnboarded: false,     
  accessToken: null,      
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    loginSuccess: (
      state,
      action: PayloadAction<{
        userId: number;
        nickname: string; 
        accessToken: string;
        isOnboarded: boolean;
      }>,
    ) => {
      state.isAuthenticated = true;
      state.userId = action.payload.userId;
      state.nickname = action.payload.nickname;
      state.accessToken = action.payload.accessToken;
      state.isOnboarded = action.payload.isOnboarded;
    },

    logout: (state) => {
      state.isAuthenticated = false;
      state.userId = null;
      state.nickname = null;
      state.isOnboarded = false;
      state.accessToken = null;
    },
    updateOnboarded: (state) => {
      state.isOnboarded = true;
    },
    updateAccessToken: (state, action: PayloadAction<string>) => {
      state.accessToken = action.payload;
    },
  },
});

export const { loginSuccess, logout, updateOnboarded, updateAccessToken } = authSlice.actions;
export default authSlice.reducer;
