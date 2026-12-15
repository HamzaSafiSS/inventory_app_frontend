export interface ApiErrorDetail {
  code?: string;
  field?: string;
  message: string;
}

export interface FieldValidationError {
  field: string;
  message: string;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  timestamp: string;
  data: T | null;
  errors?: ApiErrorDetail[] | null;
}

export interface PagedResponse<T> {
  items: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface HealthStatusResponse {
  application: string;
  status: 'UP' | 'DEGRADED' | string;
  databaseStatus: 'UP' | 'DOWN' | string;
  defaultCurrency: string;
  checkedAt: string;
}
