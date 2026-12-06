export interface FieldValidationError {
  field: string;
  message: string;
}

export interface ApiError {
  code: string;
  message: string;
  status: number;
  path?: string;
  fieldErrors?: FieldValidationError[];
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T | null;
  error: ApiError | null;
  timestamp: string;
  correlationId?: string;
}

export interface HealthStatusResponse {
  application: string;
  status: 'UP' | 'DEGRADED' | string;
  databaseStatus: 'UP' | 'DOWN' | string;
  defaultCurrency: string;
  checkedAt: string;
}

