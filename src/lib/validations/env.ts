import { z } from 'zod';

const serverEnvSchema = z.object({
  API_BASE_URL: z.string().url('API_BASE_URL must be a valid URL'),
  API_USERNAME: z.string().optional().default(''),
  API_PASSWORD: z.string().optional().default(''),
  API_TOKEN: z.string().min(1, 'API_TOKEN is required for server-side API authentication'),
  API_TIMEOUT: z.coerce.number().int().positive().default(15000),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

/**
 * Validates and returns server-only API configuration.
 * Throws a clear configuration error if required environment variables are missing.
 */
export function getServerEnv(): ServerEnv {
  const parsed = serverEnvSchema.safeParse({
    API_BASE_URL: process.env.API_BASE_URL,
    API_USERNAME: process.env.API_USERNAME,
    API_PASSWORD: process.env.API_PASSWORD,
    API_TOKEN: process.env.API_TOKEN,
    API_TIMEOUT: process.env.API_TIMEOUT ?? 15000,
  });

  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid server API configuration: ${details}`);
  }

  return parsed.data;
}
