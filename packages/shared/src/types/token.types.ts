 // License tiers — 0 means no license, 5 means full ownership transfer
export type LicenseTier = 0 | 1 | 2 | 3 | 4 | 5;

export const LICENSE_TIER_LABELS: Record<LicenseTier, string> = {
  0: 'No License',
  1: 'View',
  2: 'Download',
  3: 'Commercial',
  4: 'Edit Rights',
  5: 'Full Transfer',
};

// The core ownership record for every published design
// creator_id is IMMUTABLE — enforced by Postgres trigger
// rights_holder_id changes on every sale
export interface DesignToken {
  tokenId: string;
  pageId: string;
  projectId: string | null;
  creatorId: string;
  rightsHolderId: string;
  contentHash: string;
  humanVerified: boolean;
  mintedAt: string;
  // v2 NFT fields — always null at MVP
  nftContract: string | null;
  nftTokenId: string | null;
  nftTxHash: string | null;
  ipfsMetadataUri: string | null;
  nftMintedAt: string | null;
}

// One entry per sale — immutable audit trail
export interface RightsTransferEntry {
  id: string;
  tokenId: string;
  fromUserId: string;
  toUserId: string;
  licenseTier: LicenseTier;
  saleAmount: number;
  platformFee: number;
  royaltyAmount: number;
  sellerNet: number;
  blockchainTx: string | null;
  transferredAt: string;
}

// What the public token certificate page shows
export interface TokenWithHistory {
  token: DesignToken;
  creator: { username: string; avatarUrl: string | null };
  rightsHolder: { username: string; avatarUrl: string | null };
  transferHistory: RightsTransferEntry[];
  behavioralSummary: {
    totalTimeMs: number;
    strokeCount: number;
    undoCount: number;
    humanBadgeEligible: boolean;
  };
}

// A license held by a user for a specific token
export interface UserLicense {
  id: string;
  userId: string;
  tokenId: string;
  tier: LicenseTier;
  transactionId: string;
  grantedAt: string;
  revokedAt: string | null;
}
