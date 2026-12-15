import axios, { AxiosError } from 'axios';
import type { ApiErrorDetail, ApiResponse, FieldValidationError } from '../types/api';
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

export const apiClient = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: 15_000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  if (!config.headers['X-Correlation-Id']) {
    config.headers['X-Correlation-Id'] = createCorrelationId();
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(normalizeApiError(error))
);
