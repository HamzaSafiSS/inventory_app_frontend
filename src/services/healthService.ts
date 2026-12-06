import { apiClient } from './apiClient';
import type { ApiResponse, HealthStatusResponse } from '../types/api';

export async function fetchSystemHealth(): Promise<ApiResponse<HealthStatusResponse>> {
  const response = await apiClient.get<ApiResponse<HealthStatusResponse>>('/health');
  return response.data;
}

