import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from '@/lib/auth/password';
import { generateOpaqueToken, hashToken } from '@/lib/auth/tokens';
import {
  signLocalUploadParams,
  verifyLocalUploadParams,
} from '@/lib/storage-provider';

describe('password hashing, tokens, and upload signatures', () => {
  it('hashes and verifies passwords with Argon2id', async () => {
    const hashed = await hashPassword('UniVersePass99');
    expect(hashed).toContain('$argon2id$');
    expect(await verifyPassword(hashed, 'UniVersePass99')).toBe(true);
    expect(await verifyPassword(hashed, 'WrongPass99')).toBe(false);
  });

  it('produces deterministic SHA-256 hashes for opaque tokens', () => {
    const token = generateOpaqueToken(32);
    expect(token.length).toBeGreaterThan(30);
    expect(hashToken(token)).toBe(hashToken(token));
    expect(hashToken(token)).not.toBe(token);
  });

  it('verifies local upload HMAC signatures and rejects tampering or expiry', () => {
    const exp = Math.floor(Date.now() / 1000) + 120;
    const sig = signLocalUploadParams('avatars/u1/test.png', 'image/png', 'u1', exp);
    expect(verifyLocalUploadParams('avatars/u1/test.png', 'image/png', 'u1', exp, sig)).toBe(
      true
    );
    expect(verifyLocalUploadParams('avatars/u2/test.png', 'image/png', 'u1', exp, sig)).toBe(
      false
    );
    expect(
      verifyLocalUploadParams(
        'avatars/u1/test.png',
        'image/png',
        'u1',
        Math.floor(Date.now() / 1000) - 10,
        sig
      )
    ).toBe(false);
  });
});
