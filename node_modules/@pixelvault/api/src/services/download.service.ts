 import crypto from 'crypto';
import { getRedis } from '../lib/redis.js';
import { DownloadUsedError } from '../errors/AppError.js';

const DOWNLOAD_TOKEN_TTL = 24 * 60 * 60; // 24 hours in seconds
const TOKEN_PREFIX = 'download:';

interface DownloadMeta {
  pageId: string;
  userId: string;
  format: 'png' | 'zip';
}

export const downloadService = {
  // Generate a single-use download token stored in Redis
  // Security: 128-bit random token, 24h TTL, deleted on first use
  async generateToken(
    userId: string,
    pageId: string,
    format: 'png' | 'zip'
  ): Promise<string> {
    const token = crypto.randomBytes(16).toString('hex');
    const key = `${TOKEN_PREFIX}${token}`;
    const meta: DownloadMeta = { pageId, userId, format };

    const redis = getRedis();
    await redis.setex(key, DOWNLOAD_TOKEN_TTL, JSON.stringify(meta));

    return token;
  },

  // Consume a download token — deletes it BEFORE streaming
  // Security: DEL before stream per spec — if stream fails, user requests new token
  async consumeToken(token: string): Promise<DownloadMeta> {
    const redis = getRedis();
    const key = `${TOKEN_PREFIX}${token}`;

    const raw = await redis.get(key);

    if (!raw) {
      throw new DownloadUsedError();
    }

    // Delete BEFORE streaming — prevents reuse even if stream fails
    await redis.del(key);

    return JSON.parse(raw) as DownloadMeta;
  },

  // Build the download URL returned to the client
  buildDownloadUrl(token: string): string {
    const appUrl = process.env['APP_URL'] ?? 'http://localhost:3000';
    return `${appUrl}/assets/download/${token}`;
  },
};
