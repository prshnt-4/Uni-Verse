import { env } from './env';
import { logger } from './logger';

interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface EmailSendResult {
  delivered: boolean;
  mode: 'resend' | 'dev-log';
}

export async function sendTransactionalEmail(input: SendEmailInput): Promise<EmailSendResult> {
  if (env.RESEND_API_KEY) {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: env.EMAIL_FROM,
        to: input.to,
        subject: input.subject,
        html: input.html,
        text: input.text,
      }),
    });

    if (!response.ok) {
      const body = await response.text();
      logger.error({ status: response.status, body }, 'Resend email delivery failed');
      throw new Error('Failed to deliver transactional email');
    }

    return { delivered: true, mode: 'resend' };
  }

  // Local development adapter: emit actionable preview in server logs without external provider
  logger.info(
    {
      to: input.to,
      subject: input.subject,
      previewText: input.text,
    },
    'Transactional email logged in dev-log mode (RESEND_API_KEY not configured)'
  );

  return { delivered: true, mode: 'dev-log' };
}
