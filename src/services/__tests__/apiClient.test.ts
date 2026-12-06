import { AxiosError, AxiosHeaders } from 'axios';
import { describe, expect, it } from 'vitest';
import { NormalizedApiError, normalizeApiError } from '../apiClient';

describe('normalizeApiError', () => {
  it('extracts structured backend ApiError details', () => {
    const axiosError = new AxiosError(
      'Request failed with status code 400',
      'ERR_BAD_REQUEST',
      undefined,
      undefined,
      {
        status: 400,
        statusText: 'Bad Request',
        headers: new AxiosHeaders(),
        config: { headers: new AxiosHeaders() },
        data: {
          success: false,
          message: 'Request validation failed',
          data: null,
          correlationId: 'corr-abc',
          timestamp: new Date().toISOString(),
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Request validation failed',
            status: 400,
            path: '/api/v1/test',
            fieldErrors: [{ field: 'sku', message: 'SKU is required' }],
          },
        },
      }
    );

    const normalized = normalizeApiError(axiosError);

    expect(normalized).toBeInstanceOf(NormalizedApiError);
    expect(normalized.code).toBe('VALIDATION_ERROR');
    expect(normalized.status).toBe(400);
    expect(normalized.correlationId).toBe('corr-abc');
    expect(normalized.fieldErrors).toEqual([{ field: 'sku', message: 'SKU is required' }]);
  });

  it('normalizes network failures cleanly', () => {
    const networkError = new AxiosError('Network Error', 'ERR_NETWORK');
    const normalized = normalizeApiError(networkError);

    expect(normalized.code).toBe('NETWORK_ERROR');
    expect(normalized.status).toBe(0);
    expect(normalized.message).toContain('Unable to reach the backend server');
  });
});

