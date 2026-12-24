import crypto from 'crypto';

export const RESERVED_USERNAMES = new Set([
  'admin',
  'administrator',
  'api',
  'auth',
  'login',
  'register',
  'signup',
  'signin',
  'logout',
  'onboarding',
  'settings',
  'friends',
  'projects',
  'tasks',
  'study',
  'routine',
  'calendar',
  'analytics',
  'notes',
  'community',
  'messages',
  'notifications',
  'portfolio',
  'u',
  'health',
  'root',
  'support',
  'system',
  'uni-verse',
  'universe',
  'dayflow',
]);

export function generateOpaqueToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString('base64url');
}

export function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function normalizeUsername(username: string): string {
  return username.trim().toLowerCase().replace(/^@/, '');
}

export function isReservedUsername(username: string): boolean {
  return RESERVED_USERNAMES.has(normalizeUsername(username));
}
