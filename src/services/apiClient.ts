import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import type { ApiErrorDetail, ApiResponse, FieldValidationError } from '../types/api';
import { authSessionStore } from './authSessionStore';
import { env } from './env';

export class NormalizedApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly errors: ApiErrorDetail[];
  readonly fieldErrors: FieldValidationError[];
  readonly correlationId?: string;

  constructor(params: {
    code: string;
    message: string;
    status: number;
    errors?: ApiErrorDetail[];
    fieldErrors?: FieldValidationError[];
    correlationId?: string;
  }) {
    super(params.message);
    this.name = 'NormalizedApiError';
    this.code = params.code;
    this.status = params.status;
    this.errors = params.errors ?? [];
    this.fieldErrors = params.fieldErrors ?? [];
    this.correlationId = params.correlationId;
  }
}

export function createCorrelationId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `corr-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function extractCorrelationId(axiosError: AxiosError): string | undefined {
  const responseHeaders = axiosError.response?.headers as Record<string, unknown> | undefined;
  const fromResponse =
    (typeof responseHeaders?.['x-correlation-id'] === 'string'
      ? responseHeaders['x-correlation-id']
      : undefined) ??
    (typeof responseHeaders?.['X-Correlation-Id'] === 'string'
      ? responseHeaders['X-Correlation-Id']
      : undefined);

  if (fromResponse) {
    return fromResponse;
  }

  const requestHeaders = axiosError.config?.headers as Record<string, unknown> | undefined;
  return typeof requestHeaders?.['X-Correlation-Id'] === 'string'
    ? requestHeaders['X-Correlation-Id']
    : undefined;
}

export function normalizeApiError(error: unknown): NormalizedApiError {
  if (error instanceof NormalizedApiError) {
    return error;
  }

  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<ApiResponse<unknown>>;
    const responsePayload = axiosError.response?.data;
    const status = axiosError.response?.status ?? 0;
    const correlationId = extractCorrelationId(axiosError);
    const errors = Array.isArray(responsePayload?.errors) ? responsePayload.errors : [];

    if (responsePayload && (errors.length > 0 || typeof responsePayload.message === 'string')) {
      const fieldErrors: FieldValidationError[] = errors
        .filter((item): item is ApiErrorDetail & { field: string } => Boolean(item.field))
        .map((item) => ({ field: item.field, message: item.message }));

      const primaryCode =
        errors.find((item) => Boolean(item.code))?.code ??
        (fieldErrors.length > 0 ? 'VALIDATION_ERROR' : 'HTTP_ERROR');

      const message = responsePayload.message || errors[0]?.message || 'Request failed';

      return new NormalizedApiError({
        code: primaryCode,
        message,
        status,
        errors,
        fieldErrors,
        correlationId,
      });
    }

    const message =
      status === 0
        ? 'Unable to reach the backend server. Check that the API is running.'
        : axiosError.message || 'Request failed';

    return new NormalizedApiError({
      code: status === 0 ? 'NETWORK_ERROR' : 'HTTP_ERROR',
      message,
      status,
      correlationId,
    });
  }

  if (error instanceof Error) {
    return new NormalizedApiError({
      code: 'CLIENT_ERROR',
      message: error.message,
      status: 0,
    });
  }

  return new NormalizedApiError({
    code: 'UNKNOWN_ERROR',
    message: 'An unexpected error occurred',
    status: 0,
  });
}

const COOKIE_CSRF_PATHS = new Set([
  '/auth/refresh',
  '/auth/logout',
  '/auth/logout-all',
  '/customer-portal/auth/refresh',
  '/customer-portal/auth/logout',
]);

const SKIP_401_RETRY_PATHS = [
  '/auth/login',
  '/auth/refresh',
  '/auth/logout',
  '/auth/register',
  '/auth/register-owner',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/activate',
  '/auth/csrf',
  '/employees/invitations/accept',
  '/customer-portal/auth/login',
  '/customer-portal/auth/refresh',
  '/customer-portal/auth/logout',
  '/customer-portal/auth/register',
  '/customer-portal/auth/forgot-password',
  '/customer-portal/auth/reset-password',
];

export function readCookieValue(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const prefix = `${name}=`;
  const parts = document.cookie.split(';');
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      return decodeURIComponent(trimmed.slice(prefix.length));
    }
  }
  return null;
}

function normalizeUrlPath(url?: string): string {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) {
    try {
      const parsed = new URL(url);
      return parsed.pathname.replace(/^\/api\/v1/, '');
    } catch {
      return url;
    }
  }
  return url.startsWith('/') ? url : `/${url}`;
}

export function isPortalEndpoint(url?: string): boolean {
  return normalizeUrlPath(url).startsWith('/customer-portal');
}

function isPlatformEndpoint(url?: string): boolean {
  return normalizeUrlPath(url).startsWith('/platform');
}

const SAFE_HTTP_METHODS = new Set(['GET', 'HEAD', 'OPTIONS', 'TRACE']);

interface RetriableAxiosConfig extends InternalAxiosRequestConfig {
  _retriedAfterRefresh?: boolean;
  _retriedAfterCsrf?: boolean;
}

let csrfBootstrapInFlight: Promise<string | null> | null = null;

async function fetchCsrfFromServer(): Promise<string | null> {
  if (!csrfBootstrapInFlight) {
    csrfBootstrapInFlight = axios
      .get<ApiResponse<{ token: string; headerName: string }>>(`${env.apiBaseUrl}/auth/csrf`, {
        withCredentials: true,
        timeout: 10_000,
      })
      .then((res) => res.data?.data?.token ?? readCookieValue('XSRF-TOKEN'))
      .catch(() => readCookieValue('XSRF-TOKEN'))
      .finally(() => {
        csrfBootstrapInFlight = null;
      });
  }
  return csrfBootstrapInFlight;
}

async function ensureCsrfToken(): Promise<string | null> {
  const fromCookie = readCookieValue('XSRF-TOKEN');
  if (fromCookie) {
    return fromCookie;
  }
  return fetchCsrfFromServer();
}

export const apiClient = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: 15_000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

apiClient.interceptors.request.use(async (config) => {
  if (!config.headers['X-Correlation-Id']) {
    config.headers['X-Correlation-Id'] = createCorrelationId();
  }

  const path = normalizeUrlPath(config.url);
  const portalCall = isPortalEndpoint(path);

  if (portalCall) {
    const portalToken = authSessionStore.getPortalAccessToken();
    if (portalToken && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${portalToken}`;
    }
    delete config.headers['X-Company-Id'];
  } else {
    const employeeToken = authSessionStore.getEmployeeAccessToken();
    if (employeeToken && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${employeeToken}`;
    }

    const activeCompanyId = authSessionStore.getEmployeeActiveCompanyId();
    const isAuthCall = path.startsWith('/auth/') || path.startsWith('/employees/invitations/accept');
    if (activeCompanyId && !isPlatformEndpoint(path) && !isAuthCall && !config.headers['X-Company-Id']) {
      config.headers['X-Company-Id'] = activeCompanyId;
    }
  }

  const method = config.method?.toUpperCase() ?? 'GET';
  if (!SAFE_HTTP_METHODS.has(method) && !config.headers['X-XSRF-TOKEN']) {
    if (COOKIE_CSRF_PATHS.has(path)) {
      const csrfToken = await ensureCsrfToken();
      if (csrfToken) {
        config.headers['X-XSRF-TOKEN'] = csrfToken;
      }
    } else if (path.startsWith('/auth/') || path.startsWith('/customer-portal/auth/') || !config.headers.Authorization) {
      const existingCsrf = readCookieValue('XSRF-TOKEN');
      if (existingCsrf) {
        config.headers['X-XSRF-TOKEN'] = existingCsrf;
      }
    }
  }

  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (axios.isAxiosError(error) && error.config) {
      const originalConfig = error.config as RetriableAxiosConfig;
      const path = normalizeUrlPath(originalConfig.url);
      const method = originalConfig.method?.toUpperCase() ?? 'GET';

      // Recover once when backend rejects a cookie-scoped auth request due to missing/stale CSRF token
      const payload = error.response?.data as ApiResponse<unknown> | undefined;
      const isCsrfError =
        error.response?.status === 403 &&
        Array.isArray(payload?.errors) &&
        payload.errors.some((item) => item.code === 'CSRF_TOKEN_INVALID');

      if (isCsrfError && !SAFE_HTTP_METHODS.has(method) && !originalConfig._retriedAfterCsrf) {
        originalConfig._retriedAfterCsrf = true;
        const freshCsrf = await fetchCsrfFromServer();
        if (freshCsrf) {
          originalConfig.headers['X-XSRF-TOKEN'] = freshCsrf;
          return apiClient.request(originalConfig);
        }
      }

      if (error.response?.status === 401) {
        const shouldSkipRetry = SKIP_401_RETRY_PATHS.some((prefix) => path.startsWith(prefix));

        if (!shouldSkipRetry && !originalConfig._retriedAfterRefresh) {
          originalConfig._retriedAfterRefresh = true;
          const portalCall = isPortalEndpoint(path);
          const originalCompanyHeader = originalConfig.headers['X-Company-Id'];
          const originalCompanyId =
            typeof originalCompanyHeader === 'string' ? originalCompanyHeader : undefined;

          try {
            const nextToken = portalCall
              ? await authSessionStore.refreshPortalToken()
              : await authSessionStore.refreshEmployeeToken();

            if (nextToken) {
              if (!portalCall) {
                const currentCompanyId = authSessionStore.getEmployeeActiveCompanyId();
                if (!authSessionStore.getEmployeeAccessToken()) {
                  return Promise.reject(
                    new NormalizedApiError({
                      code: 'SESSION_CLEARED',
                      message: 'Session ended before request retry could complete.',
                      status: 401,
                    })
                  );
                }
                if (originalCompanyId && currentCompanyId !== originalCompanyId) {
                  return Promise.reject(
                    new NormalizedApiError({
                      code: 'COMPANY_CONTEXT_CHANGED',
                      message: 'Active company context changed before request retry.',
                      status: 409,
                    })
                  );
                }
              } else if (!authSessionStore.getPortalAccessToken()) {
                return Promise.reject(
                  new NormalizedApiError({
                    code: 'SESSION_CLEARED',
                    message: 'Portal session ended before request retry could complete.',
                    status: 401,
                  })
                );
              }

              originalConfig.headers.Authorization = `Bearer ${nextToken}`;
              return apiClient.request(originalConfig);
            }
          } catch {
            // Handled via expired notification below
          }

          if (portalCall) {
            authSessionStore.notifyPortalSessionExpired();
          } else {
            authSessionStore.notifyEmployeeSessionExpired();
          }
        }
      }
    }

    return Promise.reject(normalizeApiError(error));
  }
);
