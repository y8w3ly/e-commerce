const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

export class ApiError extends Error {
  status: number;
  body: unknown;

  constructor(status: number, body: unknown) {
    super(`API error ${status}`);
    this.status = status;
    this.body = body;
  }
}

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem("zaki-admin-session-v1");
    if (!raw) return null;
    const store = JSON.parse(raw);
    return store?.state?.token || null;
  } catch {
    return null;
  }
}

function parseBodyFromText(text: string): unknown {
  if (!text.trim()) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function serializeBody(body?: unknown): BodyInit | undefined {
  if (body === undefined) return undefined;
  if (body instanceof FormData) return body;
  return JSON.stringify(body);
}

export async function apiRequest<T = unknown>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const url = `${API_BASE}${path}`;
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };

  if (!(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }

  const token = getToken();
  if (token) {
    headers["Authorization"] = `Token ${token}`;
  }

  // Use ISR revalidation for GET requests so repeated navigations hit the
  // Next.js data cache. Mutations (POST/PATCH/PUT/DELETE) always bypass cache.
  const isGet = !options.method || options.method.toUpperCase() === "GET";
  const fetchOptions: RequestInit = {
    ...options,
    headers,
    ...(isGet
      ? ({ next: { revalidate: 60 } } as RequestInit)
      : { cache: "no-store" as RequestCache }),
  };

  const res = await fetch(url, fetchOptions);
  const responseText = await res.text();

  if (!res.ok) {
    const body = parseBodyFromText(responseText);
    throw new ApiError(res.status, body);
  }

  if (res.status === 204) return null as T;
  return parseBodyFromText(responseText) as T;
}

export function api_get<T = unknown>(path: string): Promise<T> {
  return apiRequest<T>(path, { method: "GET" });
}

export function api_post<T = unknown>(
  path: string,
  body?: unknown,
): Promise<T> {
  return apiRequest<T>(path, {
    method: "POST",
    body: serializeBody(body),
  });
}

export function api_put<T = unknown>(path: string, body?: unknown): Promise<T> {
  return apiRequest<T>(path, {
    method: "PUT",
    body: serializeBody(body),
  });
}

export function api_patch<T = unknown>(
  path: string,
  body?: unknown,
): Promise<T> {
  return apiRequest<T>(path, {
    method: "PATCH",
    body: serializeBody(body),
  });
}

export function api_delete<T = unknown>(path: string): Promise<T> {
  return apiRequest<T>(path, { method: "DELETE" });
}
