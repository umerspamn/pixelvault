 import bcrypt from 'bcryptjs';
import { userRepository } from '../repositories/user.repository.js';
import {
  UnauthorizedError,
  UsernameTakenError,
  SignatureInvalidError,
  NonceExpiredError,
  ValidationError,
} from '../errors/AppError.js';
import { prisma } from '../lib/prisma.js';

export const authService = {
  // Generate a one-time nonce for wallet signing
  async generateNonce(walletAddress: string): Promise<string> {
    const nonce = Math.random().toString(36).substring(2) +
      Math.random().toString(36).substring(2);

    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

    // Delete any existing unused nonces for this wallet
    await prisma.authNonce.deleteMany({
      where: { walletAddress: walletAddress.toLowerCase(), used: false },
    });

    await prisma.authNonce.create({
      data: {
        walletAddress: walletAddress.toLowerCase(),
        nonce,
        type: 'login',
        expiresAt,
      },
    });

    return nonce;
  },

  // Verify a SIWE signature — returns wallet address on success
  async verifySiwe(
    walletAddress: string,
    nonce: string,
    signature: string
  ): Promise<string> {
    const record = await prisma.authNonce.findFirst({
      where: {
        walletAddress: walletAddress.toLowerCase(),
        nonce,
        used: false,
        type: 'login',
      },
    });

    if (!record) throw new NonceExpiredError();
    if (record.expiresAt < new Date()) throw new NonceExpiredError();

    // Verify the signature using viem
    const { verifyMessage } = await import('viem');
    const valid = await verifyMessage({
      address: walletAddress as `0x${string}`,
      message: `Sign in to PixelVault Studio\nNonce: ${nonce}`,
      signature: signature as `0x${string}`,
    });

    if (!valid) throw new SignatureInvalidError();

    // Mark nonce as used — prevents replay attacks
    await prisma.authNonce.update({
      where: { id: record.id },
      data: { used: true },
    });

    return walletAddress.toLowerCase();
  },

  // Register a new user
  async createUser(data: {
    walletAddress: string;
    username: string;
    password: string;
    firstName: string;
    lastName: string;
    email?: string;
    phone?: string;
    ip: string;
  }) {
    // Check username is available
    const usernameTaken = await userRepository.usernameExists(data.username);
    if (usernameTaken) throw new UsernameTakenError();

    // Check wallet not already registered
    const walletTaken = await userRepository.walletExists(data.walletAddress);
    if (walletTaken) {
      throw new ValidationError({
        walletAddress: 'This wallet is already registered',
      });
    }

    // Hash password with cost 12 per spec
    const passwordHash = await bcrypt.hash(data.password, 12);

    return userRepository.create({
      walletAddress: data.walletAddress,
      username: data.username,
      passwordHash,
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      phone: data.phone,
      termsAcceptedAt: new Date(),
      termsAcceptedIp: data.ip,
    });
  },

  // Verify password for returning users
  async verifyPassword(walletAddress: string, password: string) {
    const user = await userRepository.findByWallet(walletAddress);

    if (!user) throw new UnauthorizedError('No account found for this wallet');

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) throw new UnauthorizedError('Incorrect password');

    if (user.isBanned) {
      throw new UnauthorizedError('This account has been suspended');
    }

    return user;
  },

  // Check if a username is available
  async checkUsername(username: string): Promise<boolean> {
    return !(await userRepository.usernameExists(username));
  },
};
