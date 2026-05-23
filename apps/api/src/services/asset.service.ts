import { GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { getR2Client, getBucketName, getPublicDomain } from '../lib/r2.js';
import sharp from 'sharp';
import crypto from 'crypto';

export const assetService = {
  async uploadBuffer(key: string, buffer: Buffer, contentType: string): Promise<string> {
    const client = getR2Client();
    const bucket = getBucketName();
    await client.send(new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: buffer,
      ContentType: contentType,
    }));
    return `${getPublicDomain()}/${key}`;
  },

  async getSignedUrl(key: string, ttlSeconds = 3600): Promise<string> {
    const client = getR2Client();
    const bucket = getBucketName();
    const command = new GetObjectCommand({ Bucket: bucket, Key: key });
    return getSignedUrl(client, command, { expiresIn: ttlSeconds });
  },

  async applyWatermark(pngBuffer: Buffer, tokenId: string): Promise<Buffer> {
    const watermarkText = process.env['SHARP_WATERMARK_TEXT'] ?? 'PixelVault - Not Licensed';
    const label = watermarkText + ' - ' + tokenId.slice(0, 8);

    const metadata = await sharp(pngBuffer).metadata();
    const imgWidth = metadata.width ?? 800;
    const imgHeight = metadata.height ?? 600;

    const baseX = Math.floor(imgWidth * 0.1);
    const baseY = Math.floor(imgHeight * 0.85);
    const offsetX = Math.floor(Math.random() * 60) - 30;
    const offsetY = Math.floor(Math.random() * 60) - 30;
    const x = Math.max(10, baseX + offsetX);
    const y = Math.max(10, Math.min(imgHeight - 20, baseY + offsetY));

    const baseOpacity = 0.55;
    const opacityVariance = (Math.random() * 0.1) - 0.05;
    const opacity = Math.max(0.3, Math.min(0.8, baseOpacity + opacityVariance));
    const alphaHex = Math.round(opacity * 255).toString(16).padStart(2, '0');

    const svgWidth = imgWidth.toString();
    const svgHeight = imgHeight.toString();
    const xStr = x.toString();
    const yStr = y.toString();
    const xPlus = (x + 1).toString();
    const yPlus = (y + 1).toString();
    const fillWhite = '#ffffff' + alphaHex;
    const fillBlack = '#000000' + alphaHex;

    const svgParts = [
      '<svg width="',
      svgWidth,
      '" height="',
      svgHeight,
      '">',
      '<text font-size="14" font-weight="bold" font-family="sans-serif"',
      ' fill="',
      fillBlack,
      '" x="',
      xPlus,
      '" y="',
      yPlus,
      '">',
      label,
      '</text>',
      '<text font-size="14" font-weight="bold" font-family="sans-serif"',
      ' fill="',
      fillWhite,
      '" x="',
      xStr,
      '" y="',
      yStr,
      '">',
      label,
      '</text>',
      '</svg>',
    ];

    const svgBuffer = Buffer.from(svgParts.join(''));

    return sharp(pngBuffer)
      .composite([{ input: svgBuffer, top: 0, left: 0 }])
      .png()
      .toBuffer();
  },

  async uploadDesignAssets(
    pageId: string,
    tokenId: string,
    pngBuffer: Buffer
  ): Promise<{ cleanUrl: string; watermarkedUrl: string }> {
    const cleanKey = 'designs/' + pageId + '/clean.png';
    const watermarkedKey = 'designs/' + pageId + '/watermarked.png';

    const hash = crypto.createHash('md5').update(pngBuffer).digest('hex').slice(0, 8);
    const watermarkedBuffer = await this.applyWatermark(pngBuffer, tokenId);

    const [cleanUrl, watermarkedUrl] = await Promise.all([
      this.uploadBuffer(cleanKey + '?v=' + hash, pngBuffer, 'image/png'),
      this.uploadBuffer(watermarkedKey + '?v=' + hash, watermarkedBuffer, 'image/png'),
    ]);

    return { cleanUrl, watermarkedUrl };
  },

  async getWatermarkedUrl(pageId: string): Promise<string> {
    const key = 'designs/' + pageId + '/watermarked.png';
    return this.getSignedUrl(key, 3600);
  },

  async getCleanUrl(pageId: string): Promise<string> {
    const key = 'designs/' + pageId + '/clean.png';
    return this.getSignedUrl(key, 3600);
  },
};