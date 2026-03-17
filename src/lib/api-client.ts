const AUTH_TOKEN_KEY = "auth_token";

export class ApiError extends Error {
  status: number;
  error: string;

  constructor(status: number, message: string, error: string) {
    super(message);
    this.status = status;
    this.error = error;
    this.name = "ApiError";
  }
}

interface ApiFetchOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  params?: Record<string, string | undefined>;
}

export async function apiFetch<T>(
  path: string,
  options: ApiFetchOptions = {}
): Promise<T> {
  const { body, params, headers: customHeaders, ...rest } = options;

  let url = `/api/v1${path}`;

  if (params) {
    const searchParams = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== "") {
        searchParams.set(key, value);
      }
    }
    const qs = searchParams.toString();
    if (qs) url += `?${qs}`;
  }

  const headers: Record<string, string> = {
    ...(customHeaders as Record<string, string>),
  };

  if (typeof window !== "undefined") {
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
  }

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...rest,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, "Network error — is the backend running?", "NetworkError");
  }

  if (response.status === 401) {
    if (typeof window !== "undefined") {
      localStorage.removeItem(AUTH_TOKEN_KEY);
      localStorage.removeItem("auth_user");
      document.cookie = "auth_token=; path=/; max-age=0";
      document.cookie = "auth_role=; path=/; max-age=0";
      window.location.href = "/login";
    }
    throw new ApiError(401, "Session expired", "Unauthorized");
  }

  if (response.status === 403) {
    throw new ApiError(403, "You don't have permission to perform this action", "Forbidden");
  }

  if (!response.ok) {
    let errorData: { message?: string; error?: string } = {};
    try {
      errorData = await response.json();
    } catch {
      /* empty body */
    }
    throw new ApiError(
      response.status,
      errorData.message || response.statusText,
      errorData.error || "Error"
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}
