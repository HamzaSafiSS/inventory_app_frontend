import { useQuery } from '@tanstack/react-query';
import { fetchSystemHealth } from '../services/healthService';

export const HEALTH_QUERY_KEY = ['system', 'health'] as const;

export function useHealthCheck() {
  return useQuery({
    queryKey: HEALTH_QUERY_KEY,
    queryFn: fetchSystemHealth,
    retry: false,
  });
}

