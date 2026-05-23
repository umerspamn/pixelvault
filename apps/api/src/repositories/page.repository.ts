 import { prisma } from '../lib/prisma.js';

export const pageRepository = {
  async listByUser(userId: string) {
    return prisma.page.findMany({
      where: { userId, deletedAt: null },
      select: {
        id: true,
        userId: true,
        projectId: true,
        title: true,
        canvasWidth: true,
        canvasHeight: true,
        thumbnailUrl: true,
        isPublished: true,
        pageOrder: true,
        sortIndex: true,
        createdAt: true,
        updatedAt: true,
        // Never return canvasJson in list endpoints
      },
      orderBy: { updatedAt: 'desc' },
    });
  },

  async getById(pageId: string) {
    return prisma.page.findFirst({
      where: { id: pageId, deletedAt: null },
      select: {
        id: true,
        userId: true,
        projectId: true,
        title: true,
        canvasWidth: true,
        canvasHeight: true,
        canvasJson: true,
        thumbnailUrl: true,
        isPublished: true,
        pageOrder: true,
        sortIndex: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  },

  async create(data: {
    userId: string;
    title: string;
    canvasWidth: number;
    canvasHeight: number;
    projectId?: string;
  }) {
    return prisma.page.create({
      data,
      select: {
        id: true,
        userId: true,
        title: true,
        canvasWidth: true,
        canvasHeight: true,
        isPublished: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  },

  async updateCanvas(pageId: string, canvasJson: unknown, title?: string) {
    return prisma.page.update({
      where: { id: pageId },
      data: {
        canvasJson: canvasJson as never,
        ...(title ? { title } : {}),
      },
      select: {
        id: true,
        updatedAt: true,
      },
    });
  },

  async softDelete(pageId: string) {
    return prisma.page.update({
      where: { id: pageId },
      data: { deletedAt: new Date() },
    });
  },
};
