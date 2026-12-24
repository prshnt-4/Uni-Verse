import pino from 'pino';
import { env } from './env';

export const logger = pino({
  level: env.LOG_LEVEL,
  base: { service: 'uni-verse-web' },
  redact: {
    paths: [
      'password',
      'passwordHash',
      'token',
      'tokenHash',
      'secret',
      'authorization',
      'cookie',
      'headers.cookie',
      'headers.authorization',
      '*.password',
      '*.token',
      '*.secret',
    ],
    censor: '[REDACTED]',
  },
});

export function getRequestId(headers?: Headers): string {
  return headers?.get('x-request-id') || crypto.randomUUID();
}
