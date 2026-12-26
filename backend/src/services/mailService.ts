import { env } from '../config/env';

// Optional transactional mail; never log recovery tokens or API credentials.
export async function sendPasswordReset(email: string, token: string): Promise<void> {
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM) throw Error('Email not configured');
  const link = new URL('/reset-password', env.FRONTEND_URL);
  link.searchParams.set('token', token);
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.EMAIL_FROM, to: [email], subject: 'PipelineOS password reset',
      text: `Reset your PipelineOS password (valid for one hour):\n${link.toString()}\nIf you did not request this, ignore this email.`
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw Error('Email delivery request failed');
}
