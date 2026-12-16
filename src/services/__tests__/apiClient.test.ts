import { AxiosError, AxiosHeaders } from 'axios';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient, NormalizedApiError, normalizeApiError } from '../apiClient';
import { authSessionStore } from '../authSessionStore';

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


describe('apiClient identity, company-context, CSRF, and 401 refresh interceptors', () => {
  const originalAdapter = apiClient.defaults.adapter;

  beforeEach(() => {
    vi.restoreAllMocks();
    authSessionStore.resetAllForTest();
    document.cookie = 'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
    apiClient.defaults.adapter = originalAdapter;
  });

  it('attaches separate bearer tokens and scopes X-Company-Id only to internal non-platform non-auth calls', async () => {
    authSessionStore.setEmployeeSession('emp-jwt', 'comp-123');
    authSessionStore.setPortalSession('portal-jwt');

    const capturedHeaders: Record<string, Record<string, string | undefined>> = {};
    apiClient.defaults.adapter = async (config) => {
      const headers = new AxiosHeaders(config.headers);
      capturedHeaders[config.url ?? 'unknown'] = {
        auth: headers.get('Authorization') as string | undefined,
        company: headers.get('X-Company-Id') as string | undefined,
      };
      return {
        data: { success: true, data: null },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    };

    await apiClient.get('/organization/hierarchy');
    await apiClient.get('/platform/companies');
    await apiClient.get('/customer-portal/companies');

    expect(capturedHeaders['/organization/hierarchy']).toEqual({
      auth: 'Bearer emp-jwt',
      company: 'comp-123',
    });
    expect(capturedHeaders['/platform/companies']).toEqual({
      auth: 'Bearer emp-jwt',
      company: undefined,
    });
    expect(capturedHeaders['/customer-portal/companies']).toEqual({
      auth: 'Bearer portal-jwt',
      company: undefined,
    });

    apiClient.defaults.adapter = originalAdapter;
  });

  it('attaches X-XSRF-TOKEN from cookie on cookie-CSRF POST endpoints', async () => {
    document.cookie = 'XSRF-TOKEN=csrf-cookie-789; path=/';

    let sentXsrf: string | undefined;
    apiClient.defaults.adapter = async (config) => {
      sentXsrf = new AxiosHeaders(config.headers).get('X-XSRF-TOKEN') as string | undefined;
      return {
        data: { success: true, data: null },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    };

    await apiClient.post('/auth/logout');
    expect(sentXsrf).toBe('csrf-cookie-789');

    apiClient.defaults.adapter = originalAdapter;
  });

  it('refreshes employee token once on 401 and retries request without calling portal handlers', async () => {
    authSessionStore.setEmployeeSession('stale-emp-jwt', 'comp-1');
    const empRefresh = vi.fn().mockResolvedValue('fresh-emp-jwt');
    const portalRefresh = vi.fn().mockResolvedValue('fresh-portal-jwt');
    authSessionStore.registerEmployeeHandlers({ refresh: empRefresh, onExpired: vi.fn() });
    authSessionStore.registerPortalHandlers({ refresh: portalRefresh, onExpired: vi.fn() });

    let attempt = 0;
    apiClient.defaults.adapter = async (config) => {
      attempt += 1;
      const authHeader = new AxiosHeaders(config.headers).get('Authorization');
      if (attempt === 1) {
        throw new AxiosError(
          'Unauthorized',
          'ERR_BAD_REQUEST',
          config,
          undefined,
          {
            status: 401,
            statusText: 'Unauthorized',
            headers: new AxiosHeaders(),
            config,
            data: { success: false, message: 'Expired', errors: [] },
          }
        );
      }
      return {
        data: { success: true, data: { authHeader } },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    };

    const response = await apiClient.get('/me/context');
    expect(attempt).toBe(2);
    expect(empRefresh).toHaveBeenCalledTimes(1);
    expect(portalRefresh).not.toHaveBeenCalled();
    expect(response.data.data.authHeader).toBe('Bearer fresh-emp-jwt');

    apiClient.defaults.adapter = originalAdapter;
  });

  it('aborts 401 retry when active company context changes while refresh is in flight', async () => {
    authSessionStore.setEmployeeSession('stale-emp-jwt', 'comp-1');
    const empRefresh = vi.fn().mockImplementation(async () => {
      // Simulate company switch completing before the 401 refresh resolves
      authSessionStore.setEmployeeSession('new-comp2-jwt', 'comp-2');
      return 'new-comp2-jwt';
    });
    authSessionStore.registerEmployeeHandlers({ refresh: empRefresh, onExpired: vi.fn() });

    let callCount = 0;
    apiClient.defaults.adapter = async (config) => {
      callCount += 1;
      throw new AxiosError(
        'Unauthorized',
        'ERR_BAD_REQUEST',
        config,
        undefined,
        {
          status: 401,
          statusText: 'Unauthorized',
          headers: new AxiosHeaders(),
          config,
          data: { success: false, message: 'Expired', errors: [] },
        }
      );
    };

    await expect(apiClient.get('/products')).rejects.toMatchObject({
      code: 'COMPANY_CONTEXT_CHANGED',
      status: 409,
    });
    // Must not replay the stale comp-1 request after comp-2 is active
    expect(callCount).toBe(1);

    apiClient.defaults.adapter = originalAdapter;
  });

  it('attaches XSRF-TOKEN cookie automatically on unauthenticated auth POSTs and portal logout', async () => {
    document.cookie = 'XSRF-TOKEN=csrf-cookie-xyz; path=/';

    const sentHeaders: Array<{ url?: string; xsrf?: string }> = [];
    apiClient.defaults.adapter = async (config) => {
      sentHeaders.push({
        url: config.url,
        xsrf: new AxiosHeaders(config.headers).get('X-XSRF-TOKEN') as string | undefined,
      });
      return {
        data: { success: true, data: null },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    };

    await apiClient.post('/auth/login', { email: 'u@example.com', password: 'SecretPassword!1' });
    await apiClient.post('/customer-portal/auth/logout');

    expect(sentHeaders).toEqual([
      { url: '/auth/login', xsrf: 'csrf-cookie-xyz' },
      { url: '/customer-portal/auth/logout', xsrf: 'csrf-cookie-xyz' },
    ]);

    apiClient.defaults.adapter = originalAdapter;
  });
});
