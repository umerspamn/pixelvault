 import type { ErrorCode } from '@pixelvault/shared';

// Base class — all errors in the app extend this
// Never throw a plain Error() anywhere in the codebase
export class AppError extends Error {
  readonly status: number;
  readonly code: ErrorCode;

  constructor(message: string, status: number, code: ErrorCode) {
    super(message);
    this.name = this.constructor.name;
    this.status = status;
    this.code = code;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Resource not found') {
    super(message, 404, 'NOT_FOUND');
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Unauthorized') {
    super(message, 401, 'UNAUTHORIZED');
  }
}

export class InsufficientTierError extends AppError {
  readonly requiredTier: number;
  readonly actualTier: number;

  constructor(requiredTier: number, actualTier: number) {
    super(
      `License tier ${requiredTier} required, user has tier ${actualTier}`,
      403,
      'INSUFFICIENT_TIER'
    );
    this.requiredTier = requiredTier;
    this.actualTier = actualTier;
  }
}

export class NotRightsHolderError extends AppError {
  constructor() {
    super('User is not the current rights holder', 403, 'NOT_RIGHTS_HOLDER');
  }
}

export class AccountBannedError extends AppError {
  constructor() {
    super('Account has been suspended', 403, 'ACCOUNT_BANNED');
  }
}

export class ListingExistsError extends AppError {
  constructor() {
    super('This token already has an active listing', 409, 'LISTING_EXISTS');
  }
}

export class InsufficientCreditsError extends AppError {
  constructor() {
    super('Insufficient credits to complete this purchase', 409, 'INSUFFICIENT_CREDITS');
  }
}

export class DownloadUsedError extends AppError {
  constructor() {
    super('This download link has already been used or expired', 410, 'DOWNLOAD_USED');
  }
}

export class ValidationError extends AppError {
  readonly fields: Record<string, string>;

  constructor(fields: Record<string, string>) {
    super('Request validation failed', 422, 'VALIDATION_ERROR');
    this.fields = fields;
  }
}

export class NonceExpiredError extends AppError {
  constructor() {
    super('Authentication nonce has expired', 401, 'NONCE_EXPIRED');
  }
}

export class SignatureInvalidError extends AppError {
  constructor() {
    super('Wallet signature could not be verified', 401, 'SIGNATURE_INVALID');
  }
}

export class UsernameTakenError extends AppError {
  constructor() {
    super('This username is already taken', 409, 'USERNAME_TAKEN');
  }
}
