import { configureStore } from '@reduxjs/toolkit';
import rootReducer from './rootReducer.ts';

// 설정된 reducer와 middleware로 스토어 생성
export const store = configureStore({ 
  reducer: rootReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: false,
    }),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;