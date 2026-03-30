/**
 * Base URL for the WireMock Admin API, configurable via environment variable.
 */
const BASE_URL =
  import.meta.env.VITE_WIREMOCK_URL ?? "http://localhost:8080";

/**
 * Generic fetch wrapper for WireMock Admin API calls.
 * Prepends the /__admin path and handles JSON serialization.
 */
export async function apiClient<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const response = await fetch(`${BASE_URL}/__admin${endpoint}`, {
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
    ...options,
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "");
    throw new Error(
      `WireMock API error: ${response.status} ${response.statusText}${errorText ? ` - ${errorText}` : ""}`
    );
  }

  const text = await response.text();
  return text ? JSON.parse(text) : ({} as T);
}
