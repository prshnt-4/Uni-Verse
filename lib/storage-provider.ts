import crypto from 'crypto';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { env, hasR2Storage } from './env';
import { AppError } from './api-response';

const ALLOWED_AVATAR_MIMES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export const MAX_AVATAR_BYTES = 5 * 1024 * 1024; // 5 MB

export interface PresignedUploadTarget {
  mode: 'r2' | 'local';
  uploadUrl: string;
  publicUrl: string;
  storageKey: string;
  method: 'PUT';
  headers: Record<string, string>;
}

function getS3Client(): S3Client {
  return new S3Client({
    region: 'auto',
    endpoint: `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: env.R2_ACCESS_KEY_ID,
      secretAccessKey: env.R2_SECRET_ACCESS_KEY,
    },
  });
}

export function signLocalUploadParams(
  key: string,
  mimeType: string,
  userId: string,
  expiresUnix: number
): string {
  const payload = `${key}:${mimeType}:${userId}:${expiresUnix}`;
  return crypto.createHmac('sha256', env.AUTH_SECRET).update(payload).digest('hex');
}

export function verifyLocalUploadParams(
  key: string,
  mimeType: string,
  userId: string,
  expiresUnix: number,
  signature: string
): boolean {
  if (!key || !signature || expiresUnix < Math.floor(Date.now() / 1000)) {
    return false;
  }
  const expected = signLocalUploadParams(key, mimeType, userId, expiresUnix);
  const sigBuf = Buffer.from(signature, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

export async function createAvatarPresignedUpload(
  userId: string,
  mimeType: string,
  byteSize: number
): Promise<PresignedUploadTarget> {
  const ext = ALLOWED_AVATAR_MIMES[mimeType.toLowerCase()];
  if (!ext) {
    throw new AppError(
      400,
      'INVALID_FILE_TYPE',
      'Avatar must be a JPEG, PNG, or WebP image'
    );
  }
  if (byteSize <= 0 || byteSize > MAX_AVATAR_BYTES) {
    throw new AppError(
      400,
      'FILE_TOO_LARGE',
      'Avatar file size must be between 1 byte and 5 MB'
    );
  }

  const fileName = `${crypto.randomUUID()}.${ext}`;
  const storageKey = `avatars/${userId}/${fileName}`;

  if (hasR2Storage()) {
    const client = getS3Client();
    const command = new PutObjectCommand({
      Bucket: env.R2_BUCKET_NAME,
      Key: storageKey,
      ContentType: mimeType,
      ContentLength: byteSize,
    });
    const uploadUrl = await getSignedUrl(client, command, { expiresIn: 300 });
    const cleanBase = env.R2_PUBLIC_URL.replace(/\/+$/, '');
    return {
      mode: 'r2',
      uploadUrl,
      publicUrl: `${cleanBase}/${storageKey}`,
      storageKey,
      method: 'PUT',
      headers: { 'Content-Type': mimeType },
    };
  }

  const expiresUnix = Math.floor(Date.now() / 1000) + 300;
  const sig = signLocalUploadParams(storageKey, mimeType, userId, expiresUnix);
  const params = new URLSearchParams({
    key: storageKey,
    mime: mimeType,
    exp: String(expiresUnix),
    sig,
  });

  return {
    mode: 'local',
    uploadUrl: `/api/v1/uploads/local?${params.toString()}`,
    publicUrl: `/uploads/${storageKey}`,
    storageKey,
    method: 'PUT',
    headers: { 'Content-Type': mimeType },
  };
}
