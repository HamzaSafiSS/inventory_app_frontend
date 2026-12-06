import { z } from 'zod';

const envSchema = z.object({
  VITE_API_BASE_URL: z
    .string()
    .trim()
    .url('VITE_API_BASE_URL must be a valid URL')
    .default('http://localhost:8080/api/v1'),
  VITE_APP_NAME: z
    .string()
    .trim()
    .min(1, 'VITE_APP_NAME must not be empty')
    .default('Enterprise Inventory'),
});

export interface AppEnv {
  apiBaseUrl: string;
  appName: string;
}

export function parseEnv(rawEnv: Record<string, unknown>): AppEnv {
  const parsed = envSchema.parse({
    VITE_API_BASE_URL: rawEnv.VITE_API_BASE_URL || undefined,
    VITE_APP_NAME: rawEnv.VITE_APP_NAME || undefined,
  });

  return {
    apiBaseUrl: parsed.VITE_API_BASE_URL.replace(/\/+$/, ''),
    appName: parsed.VITE_APP_NAME,
  };
}

export const env: AppEnv = parseEnv(import.meta.env);

