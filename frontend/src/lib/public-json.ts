export const PUBLIC_READ_TIMEOUT_MS = 4_000;

export async function getPublicJson<T>(url: string, timeoutMs = PUBLIC_READ_TIMEOUT_MS): Promise<T | null> {
  try {
    const response = await fetch(url, {cache: 'no-store', signal: AbortSignal.timeout(timeoutMs)});
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  }
}
