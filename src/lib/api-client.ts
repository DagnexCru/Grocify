type ErrorPayload = { error?: string };

const API_BASE_URL = (process.env.EXPO_PUBLIC_API_URL ?? "").replace(/\/+$/, "");
const REQUEST_TIMEOUT_MS = 5000;

let authTokenGetter: (() => Promise<string | null>) | null = null;

/** Registers a Clerk token getter so all API calls attach Authorization: Bearer <token>. */
export function setAuthTokenGetter(
  getter: (() => Promise<string | null>) | null
) {
  authTokenGetter = getter;
}

/** Detects connectivity/timeout errors across Android, iOS, and Web. */
export function isNetworkError(error: unknown): boolean {
  if (error instanceof TypeError) return true;
  if (!(error instanceof Error)) return false;
  const msg = error.message.toLowerCase();
  return (
    msg.includes("network request failed") ||
    msg.includes("failed to fetch") ||
    msg.includes("fetch failed") ||
    msg.includes("failed to connect") ||
    msg.includes("connectexception") ||
    msg.includes("econnrefused") ||
    msg.includes("enetunreach") ||
    msg.includes("networkerror") ||
    msg.includes("aborted") ||
    msg.includes("timeout") ||
    msg.includes("offline")
  );
}

/** Sends a JSON API request with Bearer auth and a 5s timeout. */
export async function requestJson<T>(
  url: string,
  init?: RequestInit
): Promise<T> {
  let token: string | null = null;
  if (authTokenGetter) {
    try {
      token = await authTokenGetter();
    } catch {
      token = null;
    }
  }

  const headers = new Headers(init?.headers);
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const targetUrl = url.startsWith("http") ? url : `${API_BASE_URL}${url}`;

  let res: Response;
  try {
    res = await fetch(targetUrl, {
      ...init,
      headers,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeoutId);
  }

  let raw: unknown = null;
  try {
    raw = await res.json();
  } catch {
    // Non-JSON response (e.g., 502 HTML or empty body) handled by res.ok check.
  }

  if (!res.ok) {
    const serverError =
      raw &&
      typeof raw === "object" &&
      "error" in raw &&
      typeof (raw as ErrorPayload).error === "string"
        ? (raw as ErrorPayload).error
        : null;

    throw new Error(serverError || `Request failed (${res.status})`);
  }

  return raw as T;
}
