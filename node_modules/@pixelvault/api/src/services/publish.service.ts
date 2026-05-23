 import crypto from 'crypto';
import { tokenRepository } from '../repositories/token.repository.js';
import { pageRepository } from '../repositories/page.repository.js';
import { NotFoundError, ValidationError } from '../errors/AppError.js';
import { prisma } from '../lib/prisma.js';
import type { BehavioralSummary } from '@pixelvault/shared';
import { BEHAVIORAL_THRESHOLDS } from '@pixelvault/shared';

export const publishService = {
  async publish(
    pageId: string,
    userId: string,
    behavioralSummary: BehavioralSummary
  ) {
    // 1. Get the page
    const page = await pageRepository.getById(pageId);
    if (!page) throw new NotFoundError('Page not found');
    if (page.userId !== userId) {
      throw new ValidationError({ page: 'You do not own this page' });
    }

    if (!page.canvasJson) {
      throw new ValidationError({ canvas: 'Canvas is empty — draw something first' });
    }

    // 2. Check if already published
    const existing = await tokenRepository.findByPageId(pageId);
    if (existing) {
      throw new ValidationError({ token: 'This page is already published' });
    }

    // 3. SHA-256 hash of canvas JSON — proof of content at publish time
    const contentHash = crypto
      .createHash('sha256')
      .update(JSON.stringify(page.canvasJson))
      .digest('hex');

    // 4. Check behavioral thresholds for Human-Made badge
    const humanVerified =
      behavioralSummary.totalTimeMs >= BEHAVIORAL_THRESHOLDS.MIN_DRAWING_TIME_MS &&
      behavioralSummary.strokeCount >= BEHAVIORAL_THRESHOLDS.MIN_STROKE_COUNT &&
      behavioralSummary.velocityVariance >= BEHAVIORAL_THRESHOLDS.MIN_VELOCITY_VARIANCE &&
      behavioralSummary.undoCount >= BEHAVIORAL_THRESHOLDS.MIN_UNDO_COUNT;

    // 5. Store behavioral log
    await prisma.behavioralLog.create({
      data: {
        pageId,
        userId,
        sessionId: behavioralSummary.sessionId,
        totalTimeMs: behavioralSummary.totalTimeMs,
        strokeCount: behavioralSummary.strokeCount,
        undoCount: behavioralSummary.undoCount,
        velocityVariance: behavioralSummary.velocityVariance,
        avgVelocity: behavioralSummary.avgVelocity,
        hesitationEvents: behavioralSummary.hesitationEvents,
        humanBadgeEligible: humanVerified,
        aiFlag: !humanVerified,
      },
    });

    // 6. Create the design token
    const token = await tokenRepository.create({
      pageId,
      creatorId: userId,
      contentHash,
      humanVerified,
    });

    // 7. Mark page as published
    await prisma.page.update({
      where: { id: pageId },
      data: { isPublished: true },
    });

    return { token, humanVerified };
  },
};
