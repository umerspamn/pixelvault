 import { prisma } from '../lib/prisma.js';

// Only layer that touches Prisma directly — never call prisma from services
export const userRepository = {
  async findByWallet(walletAddress: string) {
    return prisma.user.findUnique({
      where: { walletAddress: walletAddress.toLowerCase() },
      select: {
        id: true,
        walletAddress: true,
        username: true,
        passwordHash: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        avatarUrl: true,
        creditBalance: true,
        isBanned: true,
        createdAt: true,
      },
    });
  },

  async findById(id: string) {
    return prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        walletAddress: true,
        username: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        avatarUrl: true,
        creditBalance: true,
        isBanned: true,
        createdAt: true,
      },
    });
  },

  async usernameExists(username: string): Promise<boolean> {
    const count = await prisma.user.count({
      where: { username: username.toLowerCase() },
    });
    return count > 0;
  },

  async walletExists(walletAddress: string): Promise<boolean> {
    const count = await prisma.user.count({
      where: { walletAddress: walletAddress.toLowerCase() },
    });
    return count > 0;
  },

  async create(data: {
    walletAddress: string;
    username: string;
    passwordHash: string;
    firstName: string;
    lastName: string;
    email?: string;
    phone?: string;
    termsAcceptedAt: Date;
    termsAcceptedIp: string;
  }) {
    return prisma.user.create({
      data: {
        ...data,
        walletAddress: data.walletAddress.toLowerCase(),
        username: data.username.toLowerCase(),
      },
      select: {
        id: true,
        walletAddress: true,
        username: true,
        firstName: true,
        lastName: true,
        email: true,
        avatarUrl: true,
        creditBalance: true,
      },
    });
  },

  async updatePassword(userId: string, passwordHash: string) {
    return prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
    });
  },
};
