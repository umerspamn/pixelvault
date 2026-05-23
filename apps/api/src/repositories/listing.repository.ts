 import { prisma } from '../lib/prisma.js';

export const listingRepository = {
  async create(data: {
    tokenId: string;
    sellerId: string;
    licenseTier: number;
    price: number;
    expiresAt?: Date;
  }) {
    return prisma.listing.create({
      data: {
        tokenId: data.tokenId,
        sellerId: data.sellerId,
        licenseTier: data.licenseTier,
        price: data.price,
        expiresAt: data.expiresAt,
        status: 'active',
      },
    });
  },

  async findActive(filters: {
    tier?: number;
    minPrice?: number;
    maxPrice?: number;
    page?: number;
    pageSize?: number;
  }) {
    const page = filters.page ?? 1;
    const pageSize = filters.pageSize ?? 20;
    const skip = (page - 1) * pageSize;

    const where = {
      status: 'active',
      ...(filters.tier ? { licenseTier: filters.tier } : {}),
      ...(filters.minPrice || filters.maxPrice ? {
        price: {
          ...(filters.minPrice ? { gte: filters.minPrice } : {}),
          ...(filters.maxPrice ? { lte: filters.maxPrice } : {}),
        },
      } : {}),
    };

    const [items, total] = await Promise.all([
      prisma.listing.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
        include: {
          token: {
            include: {
              creator: {
                select: { username: true, avatarUrl: true },
              },
              page: {
                select: {
                  title: true,
                  thumbnailUrl: true,
                  thumbnailCleanUrl: true,
                },
              },
            },
          },
        },
      }),
      prisma.listing.count({ where }),
    ]);

    return { items, total, page, pageSize };
  },

  async findById(listingId: string) {
    return prisma.listing.findUnique({
      where: { id: listingId },
      include: {
        token: {
          include: {
            creator: {
              select: { username: true, avatarUrl: true },
            },
          },
        },
        seller: {
          select: { id: true, username: true },
        },
      },
    });
  },

  async findActiveByToken(tokenId: string) {
    return prisma.listing.findFirst({
      where: { tokenId, status: 'active' },
    });
  },

  async markSold(listingId: string) {
    return prisma.listing.update({
      where: { id: listingId },
      data: { status: 'sold' },
    });
  },

  async cancel(listingId: string, sellerId: string) {
    return prisma.listing.update({
      where: { id: listingId, sellerId },
      data: { status: 'cancelled' },
    });
  },
};
