export class ApiError extends Error {
  readonly status: number;
  constructor(message: string, status: number) { super(message); this.status = status; }
}

export async function api<T>(path: string, body?: unknown): Promise<T> {
  const traceId = requestId();
  const method = body === undefined ? "GET" : "POST";
  const headers = new Headers({ "X-Chapp-Trace-Id": traceId });
  if (body !== undefined) {
    headers.set("Content-Type", "application/json");
    headers.set("X-Chapp-Request", "1");
  }
  const started = performance.now();
  let status: number | undefined;
  try {
    const response = await fetch(`/chapbackend-api${path}`, {
      method, credentials: "same-origin", cache: "no-store", headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    status = response.status;
    if (!response.ok) throw new ApiError(response.status === 401 ? "Sign in to continue." : response.status === 403 ? "Your login has not been linked to a learner account yet." : "The service could not complete this request. Please try again.", response.status);
    if (!response.headers.get("Content-Type")?.includes("json")) throw new ApiError("The service is starting. Please try again shortly.", 503);
    return await response.json() as T;
  } catch (error) {
    // Keep query strings, exercise IDs, payloads, and session details out of diagnostics.
    const route = path.split("?")[0].replace(/[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}/gi, "[id]");
    console.warn("Chapp API request failed", { traceId, method, route, status, ms: Math.round(performance.now() - started) });
    throw error;
  }
}

export function requestId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
