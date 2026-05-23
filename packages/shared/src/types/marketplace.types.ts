import type { LicenseTier } from './token.types.js';

export type ListingStatus = 'active' | 'sold' | 'cancelled' | 'expired';
export type TransactionStatus = 'pending' | 'completed' | 'refunded' | 'disputed';

// A design listed for sale in the marketplace
export interface Listing {
  id: string;
  tokenId: string;
  sellerId: string;
  licenseTier: LicenseTier;
  price: number;
  status: ListingStatus;
  expiresAt: string | null;
  createdAt: string;
  // Joined fields for display in the marketplace
  pageTitle?: string;
  thumbnailUrl?: string | null;
  creatorUsername?: string;
}

// Financial record for every purchase
export interface Transaction {
  id: string;
  listingId: string;
  buyerId: string;
  sellerId: string;
  amount: number;
  platformFee: number;
  royalty: number;
  sellerNet: number;
  status: TransactionStatus;
  completedAt: string | null;
  createdAt: string;
}

// Input when creating a new listing
export interface CreateListingInput {
  tokenId: string;
  tier: LicenseTier;
  price: number;
  expiresAt?: string;
}

// Marketplace filter and sort options
export type FilterSort =
  | 'newest'
  | 'oldest'
  | 'price_asc'
  | 'price_desc'
  | 'trending';

export interface MarketplaceFilters {
  tier?: LicenseTier;
  minPrice?: number;
  maxPrice?: number;
  sort?: FilterSort;
  page?: number;
}
