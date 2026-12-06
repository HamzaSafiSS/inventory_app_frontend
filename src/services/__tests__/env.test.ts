import { describe, expect, it } from 'vitest';
import { parseEnv } from '../env';

describe('parseEnv', () => {
  it('provides safe defaults when optional env variables are omitted', () => {
    const parsed = parseEnv({});

    expect(parsed.apiBaseUrl).toBe('http://localhost:8080/api/v1');
    expect(parsed.appName).toBe('Enterprise Inventory');
  });

  it('strips trailing slashes from VITE_API_BASE_URL', () => {
    const parsed = parseEnv({
      VITE_API_BASE_URL: 'https://api.example.com/api/v1///',
      VITE_APP_NAME: 'Test Inventory',
    });

    expect(parsed.apiBaseUrl).toBe('https://api.example.com/api/v1');
    expect(parsed.appName).toBe('Test Inventory');
  });

  it('throws when VITE_API_BASE_URL is invalid', () => {
    expect(() =>
      parseEnv({
        VITE_API_BASE_URL: 'not-a-valid-url',
      })
    ).toThrow();
  });
});

