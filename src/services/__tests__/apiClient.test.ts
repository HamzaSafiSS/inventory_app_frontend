import { AxiosError, AxiosHeaders } from 'axios';
import { describe, expect, it } from 'vitest';
import { NormalizedApiError, normalizeApiError } from '../apiClient';

describe('normalizeApiError', () => {
  it('extracts field validation entries from backend ApiResponse.errors[] and X-Correlation-Id header', () => {
    const axiosError = new AxiosError(
      'Request failed with status code 400',
      'ERR_BAD_REQUEST',
      { headers: new AxiosHeaders({ 'X-Correlation-Id': 'corr-req-1' }) },
      undefined,
      {
        status: 400,
        statusText: 'Bad Request',
        headers: new AxiosHeaders({ 'x-correlation-id': 'corr-abc' }),
        config: { headers: new AxiosHeaders() },
        data: {
          success: false,
          message: 'Validation failed',
          timestamp: new Date().toISOString(),
          data: null,
          errors: [{ field: 'sku', message: 'SKU is required' }],
        },
      }
    );

    const normalized = normalizeApiError(axiosError);

    expect(normalized).toBeInstanceOf(NormalizedApiError);
    expect(normalized.code).toBe('VALIDATION_ERROR');
    expect(normalized.status).toBe(400);
    expect(normalized.correlationId).toBe('corr-abc');
    expect(normalized.errors).toEqual([{ field: 'sku', message: 'SKU is required' }]);
    expect(normalized.fieldErrors).toEqual([{ field: 'sku', message: 'SKU is required' }]);
  });

  it('extracts domain error codes from backend ApiResponse.errors[]', () => {
    const axiosError = new AxiosError(
      'Request failed with status code 409',
      'ERR_BAD_REQUEST',
      { headers: new AxiosHeaders({ 'X-Correlation-Id': 'corr-req-409' }) },
      undefined,
      {
        status: 409,
        statusText: 'Conflict',
        headers: new AxiosHeaders(),
        config: { headers: new AxiosHeaders({ 'X-Correlation-Id': 'corr-req-409' }) },
        data: {
          success: false,
          message: 'Insufficient available stock for reservation',
          timestamp: new Date().toISOString(),
          data: null,
          errors: [{ code: 'INSUFFICIENT_STOCK', message: 'Insufficient available stock for reservation' }],
        },
      }
    );

    const normalized = normalizeApiError(axiosError);

    expect(normalized.code).toBe('INSUFFICIENT_STOCK');
    expect(normalized.status).toBe(409);
    expect(normalized.correlationId).toBe('corr-req-409');
    expect(normalized.fieldErrors).toEqual([]);
  });

  it('normalizes network failures cleanly', () => {
    const networkError = new AxiosError('Network Error', 'ERR_NETWORK');
    const normalized = normalizeApiError(networkError);

    expect(normalized.code).toBe('NETWORK_ERROR');
    expect(normalized.status).toBe(0);
    expect(normalized.message).toContain('Unable to reach the backend server');
  });
});
