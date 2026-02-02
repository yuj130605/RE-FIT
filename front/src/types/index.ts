// Re-export all types from individual modules
export * from './auction';
export * from './auth';
export * from './chat';
export * from './clothes';
//export * from './common';
export * from './fitting';
export * from './metadata';
export * from './purchase';
//export * from './purchaseRequest';
export * from './snap';
export * from './trade';
export * from './user';
export * from './wishlist';

// Re-export domain types
export * from './domain/userTypes';
export * from './domain/authTypes';
export * from './domain/bidTypes';
export * from './domain/chatTypes';
export * from './domain/clothesTypes';
export * from './domain/imageTypes';
export * from './domain/purchaseTypes';
export * from './domain/salesTypes';
export * from './domain/tradeTypes';
export * from './domain/wishlistTypes';

// Type aliases for convenience
export type { ClothesDetailResponse as Product } from './clothes';
