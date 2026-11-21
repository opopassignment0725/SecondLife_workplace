const BASE = (import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000").replace(/\/$/, "");
const KEY = "secondlife-access-token";
export const sessionToken = () => sessionStorage.getItem(KEY) || "";
export const saveToken = (token: string) => token ? sessionStorage.setItem(KEY, token) : sessionStorage.removeItem(KEY);
export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}
export async function api<T>(path: string, body?: unknown): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  try {
    const token = sessionToken();
    const response = await fetch(BASE + path, {
      method: body === undefined ? "GET" : "POST",
      headers: { ...(body === undefined ? {} : { "Content-Type": "application/json" }), ...(token ? { Authorization: "Bearer " + token } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body), signal: controller.signal,
    });
    const data = await response.json();
    if (!response.ok) {
      const detail = data.detail;
      throw new ApiError(typeof detail === "string" ? detail : detail?.message || "Request rejected. Check your input and try again.", response.status);
    }
    return data as T;
  } catch (e) {
    if (e instanceof ApiError) throw e;
    throw new ApiError("Cannot reach the backend. Check the connection, then refresh before retrying a change.", 0);
  } finally { clearTimeout(timer); }
}
