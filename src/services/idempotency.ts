export function createIdempotencyKey(scope = 'op'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${scope}-${crypto.randomUUID()}`;
  }
  return `${scope}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function idempotencyHeaders(scope: string): Record<string, string> {
  return {
    'Idempotency-Key': createIdempotencyKey(scope),
  };
}

