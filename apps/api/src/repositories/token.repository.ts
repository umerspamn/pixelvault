 import { prisma } from '../lib/prisma.js';

export const tokenRepository = {
  async create(data: {
    pageId: string;
    creatorId: string;
    contentHash: string;
    humanVerified: boolean;
    projectId?: string;
  }) {
    return prisma.designToken.create({
      data: {
        pageId: data.pageId,
        creatorId: data.creatorId,
        rightsHolderId: data.creatorId,
        contentHash: data.contentHash,
        humanVerified: data.humanVerified,
        projectId: data.projectId,
      },
    });
  },

  async findByPageId(pageId: string) {
    return prisma.designToken.findUnique({
      where: { pageId },
    });
  },

  async findByTokenId(tokenId: string) {
    return prisma.designToken.findUnique({
      where: { tokenId },
      include: {
        creator: {
          select: {
            username: true,
            avatarUrl: true,
          },
        },
        rightsHolder: {
          select: {
            username: true,
            avatarUrl: true,
          },
        },
        transfersFrom: {
          orderBy: { transferredAt: 'desc' },
        },
      },
    });
  },

  async findByCreator(creatorId: string) {
    return prisma.designToken.findMany({
      where: { creatorId },
      orderBy: { mintedAt: 'desc' },
    });
  },
};
