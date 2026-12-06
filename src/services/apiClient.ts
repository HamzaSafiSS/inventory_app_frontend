import axios, { AxiosError } from 'axios';
import type { ApiError, ApiResponse, FieldValidationError } from '../types/api';
import { env } from './env';

export class NormalizedApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly fieldErrors: FieldValidationError[];
  readonly correlationId?: string;

  constructor(params: {
    code: string;
    message: string;
    status: number;
    fieldErrors?: FieldValidationError[];
    correlationId?: string;
  }) {
    super(params.message);
    this.name = 'NormalizedApiError';
    this.code = params.code;
    this.status = params.status;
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

export function normalizeApiError(error: unknown): NormalizedApiError {
  if (error instanceof NormalizedApiError) {
    return error;
  }

  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<ApiResponse<unknown>>;
    const responsePayload = axiosError.response?.data;
    const apiError: ApiError | null | undefined = responsePayload?.error;

    if (apiError) {
      return new NormalizedApiError({
        code: apiError.code,
        message: apiError.message,
        status: apiError.status,
        fieldErrors: apiError.fieldErrors,
        correlationId: responsePayload?.correlationId,
      });
    }

    const status = axiosError.response?.status ?? 0;
    const message =
      status === 0
        ? 'Unable to reach the backend server. Check that the API is running.'
        : axiosError.message || 'Request failed';

    return new NormalizedApiError({
      code: status === 0 ? 'NETWORK_ERROR' : 'HTTP_ERROR',
      message,
      status,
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

