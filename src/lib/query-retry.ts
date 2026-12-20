const MAX_RETRIES = 3;
const FINAL_ERROR = /\.errors\.(notFound|forbidden|invalid|demo)$/;

export function shouldRetry(failureCount: number, error: unknown): boolean {
  const key = (error as { key?: unknown } | null)?.key;
  if (typeof key === 'string' && FINAL_ERROR.test(key)) return false;
  return failureCount < MAX_RETRIES;
}
