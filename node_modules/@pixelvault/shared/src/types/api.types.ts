 // Every API response follows this shape — no exceptions
export interface ApiResponse<T = unknown> {
  data?: T;
  error?: string;
  code?: ErrorCode;
  requestId: string;
}

// All possible error codes in the system
export type ErrorCode =
  | 'UNAUTHORIZED'
  | 'INSUFFICIENT_TIER'
  | 'NOT_RIGHTS_HOLDER'
  | 'ACCOUNT_BANNED'
  | 'NOT_FOUND'
  | 'LISTING_EXISTS'
  | 'INSUFFICIENT_CREDITS'
  | 'DOWNLOAD_USED'
  | 'VALIDATION_ERROR'
  | 'RATE_LIMITED'
  | 'INTERNAL_ERROR'
  | 'NONCE_EXPIRED'
  | 'NONCE_INVALID'
  | 'SIGNATURE_INVALID'
  | 'USERNAME_TAKEN';

// Auth
export interface NonceResponse {
  nonce: string;
}

export interface VerifyRequest {
  message: string;
  signature: string;
}

export interface UsernameCheckResponse {
  available: boolean;
}

// Downloads
export interface DownloadRequest {
  format: 'png' | 'zip';
}

export interface DownloadResponse {
  url: string;
}

// Pagination
export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}
