import crypto from 'node:crypto';
import { getServerEnv } from '@/lib/validations/env';

/**
 * Generates the x-nonce header expected by Brocamp Tool API:
 * base64(32 random bytes) + "-" + base36 timestamp.
 */
export function generateNonce(): string {
  const bytes = crypto.randomBytes(32);
  const timestamp = Date.now().toString(36);
  return `${bytes.toString('base64')}-${timestamp}`;
}

/**
 * Builds server-side authentication and request-tracing headers.
 * Never exposed to browser clients.
 */
export async function getBrototypeAuthHeaders(): Promise<Record<string, string>> {
  const env = getServerEnv();
  return {
    Authorization: `Bearer ${env.API_TOKEN}`,
    'x-transaction-id': crypto.randomUUID(),
    'x-nonce': generateNonce(),
  };
}
