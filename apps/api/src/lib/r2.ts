 import { S3Client } from '@aws-sdk/client-s3';

function getR2Config() {
  const accountId = process.env['R2_ACCOUNT_ID'];
  const accessKeyId = process.env['R2_ACCESS_KEY_ID'];
  const secretAccessKey = process.env['R2_SECRET_ACCESS_KEY'];

  if (!accountId || !accessKeyId || !secretAccessKey) {
    throw new Error('R2 environment variables are not set');
  }

  return { accountId, accessKeyId, secretAccessKey };
}

// Single R2 client instance
let r2Instance: S3Client | null = null;

export function getR2Client(): S3Client {
  if (!r2Instance) {
    const { accountId, accessKeyId, secretAccessKey } = getR2Config();

    r2Instance = new S3Client({
      region: 'auto',
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
    });
  }
  return r2Instance;
}

export function getBucketName(): string {
  const bucket = process.env['R2_BUCKET_NAME'];
  if (!bucket) throw new Error('R2_BUCKET_NAME is not set');
  return bucket;
}

export function getPublicDomain(): string {
  const domain = process.env['R2_PUBLIC_DOMAIN'];
  if (!domain) throw new Error('R2_PUBLIC_DOMAIN is not set');
  return domain;
}
