import type { ApiErrorPayload } from "@/lib/contracts";

export async function readJson<T>(response: Response): Promise<T | null> {
  try {
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

export function apiErrorMessage(
  payload: ApiErrorPayload | null | undefined,
  fallback: string,
): string {
  if (payload?.error && payload.error.trim().length > 0) {
    return payload.error;
  }

  return fallback;
}
