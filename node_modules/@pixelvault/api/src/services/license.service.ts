 import type { LicenseTier } from '@pixelvault/shared';

// Stub for Phase 1 — full implementation comes in Phase 7 (Marketplace)
// The middleware imports this so it needs to exist now
export const licenseService = {
  async getUserTier(
    _userId: string,
    _tokenId: string
  ): Promise<LicenseTier> {
    // TODO Phase 7: check design_tokens.creator_id then user_licenses table
    return 0;
  },

  async checkAccess(
    _userId: string,
    _tokenId: string,
    _requiredTier: LicenseTier
  ): Promise<boolean> {
    // TODO Phase 7
    return false;
  },
};
