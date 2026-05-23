import { prisma } from '../lib/prisma.js';

export const projectRepository = {
  async create(data: {
    userId: string;
    title: string;
    description?: string;
  }) {
    return prisma.project.create({
      data: {
        userId: data.userId,
        title: data.title,
        description: data.description,
      },
      select: {
        id: true,
        userId: true,
        title: true,
        description: true,
        pageCount: true,
        isPublished: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  },

  async listByUser(userId: string) {
    return prisma.project.findMany({
      where: { userId, deletedAt: null },
      select: {
        id: true,
        userId: true,
        title: true,
        description: true,
        pageCount: true,
        isPublished: true,
        createdAt: true,
        updatedAt: true,
        pages: {
          where: { deletedAt: null },
          select: {
            id: true,
            title: true,
            thumbnailUrl: true,
            pageOrder: true,
          },
          orderBy: { pageOrder: 'asc' },
          take: 4,
        },
      },
      orderBy: { updatedAt: 'desc' },
    });
  },

  async getById(projectId: string) {
    return prisma.project.findFirst({
      where: { id: projectId, deletedAt: null },
      include: {
        pages: {
          where: { deletedAt: null },
          select: {
            id: true,
            title: true,
            thumbnailUrl: true,
            pageOrder: true,
            isPublished: true,
            canvasWidth: true,
            canvasHeight: true,
            createdAt: true,
            updatedAt: true,
          },
          orderBy: { pageOrder: 'asc' },
        },
      },
    });
  },

  async addPage(projectId: string) {
    return prisma.project.update({
      where: { id: projectId },
      data: { pageCount: { increment: 1 } },
    });
  },

  async softDelete(projectId: string) {
    return prisma.project.update({
      where: { id: projectId },
      data: { deletedAt: new Date() },
    });
  },

  async update(projectId: string, data: { title?: string; description?: string }) {
    return prisma.project.update({
      where: { id: projectId },
      data,
    });
  },
};