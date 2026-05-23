 import { prisma } from '../lib/prisma.js';
import { listingRepository } from '../repositories/listing.repository.js';
import { tokenRepository } from '../repositories/token.repository.js';
import {
  NotFoundError,
  ValidationError,
  InsufficientCreditsError,
  NotRightsHolderError,
  ListingExistsError,
} from '../errors/AppError.js';
function computeFees(saleAmount: number) {
  const platformFee = +(saleAmount * 0.08).toFixed(2);
  const royalty = +(saleAmount * 0.05).toFixed(2);
  const sellerNet = +(saleAmount - platformFee - royalty).toFixed(2);
  return { platformFee, royalty, sellerNet };
}

export const marketplaceService = {
  // Create a listing — only rights holder can list
  async createListing(data: {
    tokenId: string;
    sellerId: string;
    licenseTier: number;
    price: number;
    expiresAt?: string;
  }) {
    // Verify seller is current rights holder
    const token = await tokenRepository.findByTokenId(data.tokenId);
    if (!token) throw new NotFoundError('Token not found');
    if (token.rightsHolderId !== data.sellerId) throw new NotRightsHolderError();

    // Check no active listing exists
    const existing = await listingRepository.findActiveByToken(data.tokenId);
    if (existing) throw new ListingExistsError();

    return listingRepository.create({
      tokenId: data.tokenId,
      sellerId: data.sellerId,
      licenseTier: data.licenseTier,
      price: data.price,
      expiresAt: data.expiresAt ? new Date(data.expiresAt) : undefined,
    });
  },

  /**
   * Atomic purchase transaction — all 12 steps or nothing.
   *
   * Security: Never split across multiple DB calls.
   * All financial operations inside a single prisma.$transaction.
   *
   * Steps:
   * 1. Verify listing is active
   * 2. Verify buyer has sufficient credits
   * 3. Compute fees (8% platform, 5% royalty)
   * 4. Debit buyer
   * 5. Credit seller net amount
   * 6. Credit creator royalty (even if creator is seller)
   * 7. Update rights_holder_id
   * 8. Insert user_license
   * 9. Insert transaction record
   * 10. Insert rights_transfer_log
   * 11. Mark listing sold
   * 12. Insert credit_ledger entries (immutable audit log)
   */
  async purchase(listingId: string, buyerId: string) {
    const listing = await listingRepository.findById(listingId);
    if (!listing) throw new NotFoundError('Listing not found');
    if (listing.status !== 'active') {
      throw new ValidationError({ listing: 'This listing is no longer available' });
    }

    const token = await tokenRepository.findByTokenId(listing.tokenId);
    if (!token) throw new NotFoundError('Token not found');

    // Cannot buy your own listing
    if (listing.sellerId === buyerId) {
      throw new ValidationError({ buyer: 'You cannot purchase your own listing' });
    }

    const saleAmount = Number(listing.price);
    const { platformFee, royalty, sellerNet } = computeFees(saleAmount);
    const creatorId = token.creatorId;
    const sellerId = listing.sellerId;

    return prisma.$transaction(async (tx) => {
      // 1. Verify buyer credits inside transaction
      const buyer = await tx.user.findUnique({
        where: { id: buyerId },
        select: { creditBalance: true },
      });
      if (!buyer) throw new NotFoundError('Buyer not found');

      const balance = Number(buyer.creditBalance);
      if (balance < saleAmount) throw new InsufficientCreditsError();

      // 2. Debit buyer
      await tx.user.update({
        where: { id: buyerId },
        data: { creditBalance: { decrement: saleAmount } },
      });

      // 3. Credit seller net
      await tx.user.update({
        where: { id: sellerId },
        data: { creditBalance: { increment: sellerNet } },
      });

      // 4. Credit creator royalty
      // Even if creator is the seller — royalty is always paid to creator
      await tx.user.update({
        where: { id: creatorId },
        data: { creditBalance: { increment: royalty } },
      });

      // 5. Update rights holder
      await tx.designToken.update({
        where: { tokenId: listing.tokenId },
        data: { rightsHolderId: buyerId },
      });

      // 6. Insert transaction record
      const transaction = await tx.transaction.create({
        data: {
          listingId,
          buyerId,
          sellerId,
          amount: saleAmount,
          platformFee,
          royalty,
          sellerNet,
          status: 'completed',
          completedAt: new Date(),
        },
      });

      // 7. Grant license to buyer
      await tx.userLicense.create({
        data: {
          userId: buyerId,
          tokenId: listing.tokenId,
          tier: listing.licenseTier,
          transactionId: transaction.id,
        },
      });

      // 8. Insert rights transfer log
      await tx.rightsTransferLog.create({
        data: {
          tokenId: listing.tokenId,
          fromUserId: sellerId,
          toUserId: buyerId,
          licenseTier: listing.licenseTier,
          saleAmount,
          platformFee,
          royaltyAmount: royalty,
          sellerNet,
        },
      });

      // 9. Mark listing sold
      await tx.listing.update({
        where: { id: listingId },
        data: { status: 'sold' },
      });

      // 10. Immutable credit ledger entries
      await tx.creditLedger.createMany({
        data: [
          {
            userId: buyerId,
            amount: -saleAmount,
            type: 'purchase',
            refId: transaction.id,
          },
          {
            userId: sellerId,
            amount: sellerNet,
            type: 'sale',
            refId: transaction.id,
          },
          {
            userId: creatorId,
            amount: royalty,
            type: 'royalty',
            refId: transaction.id,
          },
        ],
      });

      return transaction;
    });
  },

  // Get transaction history for a user
  async getTransactions(userId: string) {
    return prisma.transaction.findMany({
      where: {
        OR: [{ buyerId: userId }, { sellerId: userId }],
      },
      orderBy: { createdAt: 'desc' },
      include: {
        listing: {
          include: {
            token: {
              include: {
                page: { select: { title: true } },
              },
            },
          },
        },
      },
    });
  },

  // Add credits to a user account (for testing/admin)
  async addCredits(userId: string, amount: number) {
    return prisma.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id: userId },
        data: { creditBalance: { increment: amount } },
        select: { id: true, creditBalance: true },
      });

      await tx.creditLedger.create({
        data: {
          userId,
          amount,
          type: 'purchase',
          refId: userId,
        },
      });

      return user;
    });
  },
};
