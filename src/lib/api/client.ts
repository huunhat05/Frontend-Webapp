// HTTP client gọi backend Snaf hiện có (Spring Boot, /api/v1). Tương đương
// ApiClient + _AuthInterceptor của bản Flutter:
// - Envelope { code, message, result } → trả về `result`, lỗi ném ApiError.
// - Gắn Bearer token cho endpoint không công khai.
// - 401 → refresh token MỘT lần (dùng chung một promise cho các request song
//   song) rồi gửi lại; refresh thất bại → xoá token + báo force-logout.

import { tokenStorage } from "./tokens";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "https://snaf.xemtruyen.live/api/v1";

export const GOOGLE_CLIENT_ID =
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ??
  "692409467167-44553lqf629u02pfddgi1ts1htr6udr9.apps.googleusercontent.com";

const PUBLIC_PATHS = [
  "/auth/login",
  "/auth/google",
  "/auth/register",
  "/auth/verify-otp",
  "/auth/resend-otp",
  "/auth/refresh",
  "/auth/forgot-password",
  "/auth/reset-password",
];

const isPublicPath = (path: string) => PUBLIC_PATHS.some((p) => path.endsWith(p));

export class ApiError extends Error {
  readonly code: string;
  readonly fieldErrors?: Record<string, string>;

  constructor(code: string, message: string, fieldErrors?: Record<string, string>) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.fieldErrors = fieldErrors;
  }

  /** Ưu tiên lỗi theo field (validation_error), gộp thành nhiều dòng. */
  get friendlyMessage(): string {
    if (this.fieldErrors && Object.keys(this.fieldErrors).length > 0) {
      return Object.values(this.fieldErrors).join("\n");
    }
    return this.message;
  }
}

/** Lấy thông điệp hiển thị được từ một lỗi bất kỳ. */
export function errorMessage(e: unknown, fallback = "Có lỗi xảy ra, vui lòng thử lại."): string {
  if (e instanceof ApiError) return e.friendlyMessage;
  return fallback;
}

// ── Force logout ────────────────────────────────────────────────────────────

type Listener = () => void;
const forceLogoutListeners = new Set<Listener>();

/** Đăng ký nhận sự kiện khi refresh token thất bại (phiên hết hạn). */
export function onForceLogout(fn: Listener): () => void {
  forceLogoutListeners.add(fn);
  return () => forceLogoutListeners.delete(fn);
}

// ── Bảo trì ─────────────────────────────────────────────────────────────────

const maintenanceListeners = new Set<Listener>();
const MAINTENANCE_THROTTLE_MS = 10_000;
let lastMaintenanceSignal = 0;

/**
 * Đăng ký nhận tín hiệu khi backend trả 503 "maintenance" — để tải lại app status
 * và đưa user sang màn bảo trì ngay, thay vì chỉ báo lỗi từng request.
 */
export function onMaintenance(fn: Listener): () => void {
  maintenanceListeners.add(fn);
  return () => maintenanceListeners.delete(fn);
}

function signalMaintenance() {
  const now = Date.now();
  if (now - lastMaintenanceSignal < MAINTENANCE_THROTTLE_MS) return;
  lastMaintenanceSignal = now;
  maintenanceListeners.forEach((fn) => fn());
}

// ── Request ─────────────────────────────────────────────────────────────────

type Query = Record<string, string | number | boolean | undefined | null>;

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  query?: Query;
  /** Object → JSON; FormData → multipart. */
  body?: unknown;
  /** Mặc định 15s như Dio receiveTimeout của bản Flutter. */
  timeoutMs?: number;
  /** Gửi header Authorization kể cả khi path công khai (vd /auth/logout). */
  headers?: Record<string, string>;
}

function buildUrl(path: string, query?: Query) {
  const url = new URL(API_BASE_URL + path);
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null) url.searchParams.set(k, String(v));
    }
  }
  return url.toString();
}

async function send(path: string, opts: RequestOptions, token: string | null): Promise<Response> {
  const headers: Record<string, string> = { Accept: "application/json", ...opts.headers };
  let body: BodyInit | undefined;
  if (opts.body instanceof FormData) {
    body = opts.body; // trình duyệt tự đặt multipart boundary
  } else if (opts.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(opts.body);
  }
  if (token && !isPublicPath(path)) headers.Authorization = `Bearer ${token}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs ?? 15000);
  try {
    return await fetch(buildUrl(path, opts.query), {
      method: opts.method ?? "GET",
      headers,
      body,
      signal: controller.signal,
    });
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") {
      throw new ApiError("network_timeout", "Kết nối quá hạn, vui lòng thử lại.");
    }
    throw new ApiError("network_error", "Không thể kết nối máy chủ, kiểm tra mạng và thử lại.");
  } finally {
    clearTimeout(timer);
  }
}

async function toApiError(resp: Response): Promise<ApiError> {
  let data: unknown;
  try {
    data = await resp.json();
  } catch {
    return new ApiError("server_error", `Máy chủ trả về lỗi không xác định (HTTP ${resp.status}).`);
  }
  if (data && typeof data === "object") {
    const d = data as { code?: string; message?: string; result?: unknown };
    const code = d.code ?? "unknown_error";
    let fieldErrors: Record<string, string> | undefined;
    if (code === "validation_error" && d.result && typeof d.result === "object") {
      fieldErrors = Object.fromEntries(
        Object.entries(d.result as Record<string, unknown>).map(([k, v]) => [k, String(v)]),
      );
    }
    return new ApiError(code, d.message ?? "Có lỗi xảy ra, vui lòng thử lại.", fieldErrors);
  }
  return new ApiError("server_error", `Máy chủ trả về lỗi không xác định (HTTP ${resp.status}).`);
}

type RefreshResult = "ok" | "invalid" | "network";

let refreshing: Promise<RefreshResult> | null = null;

async function callRefresh(refreshToken: string): Promise<RefreshResult> {
  let resp: Response;
  try {
    resp = await send("/auth/refresh", { method: "POST", body: { refreshToken } }, null);
  } catch {
    // Mất mạng / timeout (vd tab vừa mở lại khi mạng chưa có) — KHÔNG phải
    // phiên hết hạn, giữ nguyên token để lần sau thử lại.
    return "network";
  }
  if (resp.status >= 500) return "network";
  if (!resp.ok) return "invalid";
  try {
    const data = (await resp.json()) as {
      code?: string;
      result?: { accessToken?: string; refreshToken?: string };
    };
    const r = data.result;
    if (data.code === "success" && r?.accessToken && r.refreshToken) {
      tokenStorage.saveTokens(r.accessToken, r.refreshToken);
      return "ok";
    }
    return "invalid";
  } catch {
    return "network";
  }
}

/**
 * Backend xoay vòng refresh token và phát hiện dùng lại (dùng lại token cũ
 * → thu hồi cả họ token). Nhiều tab cùng nhận 401 sẽ cùng gửi token cũ →
 * bị đăng xuất hết. Web Locks API xếp hàng refresh giữa các tab: tab vào
 * sau thấy token trong storage đã khác token mình dùng → tab trước đã làm
 * mới rồi, chỉ cần gửi lại request.
 */
async function refreshTokens(failedAccessToken: string | null): Promise<RefreshResult> {
  const run = async (): Promise<RefreshResult> => {
    const current = tokenStorage.accessToken();
    if (current && current !== failedAccessToken) return "ok";
    const refreshToken = tokenStorage.refreshToken();
    if (!refreshToken) return "invalid";
    return callRefresh(refreshToken);
  };
  if (typeof navigator !== "undefined" && navigator.locks) {
    return navigator.locks.request("snaf-token-refresh", run);
  }
  return run();
}

/** Gọi API, trả `result` của envelope hoặc null khi không có dữ liệu (204 / result null). */
async function request(path: string, opts: RequestOptions): Promise<unknown> {
  const usedToken = tokenStorage.accessToken();
  let resp = await send(path, opts, usedToken);

  if (resp.status === 401 && !isPublicPath(path)) {
    refreshing ??= refreshTokens(usedToken).finally(() => {
      refreshing = null;
    });
    const result = await refreshing;
    if (result === "ok") {
      resp = await send(path, opts, tokenStorage.accessToken());
    } else if (result === "invalid") {
      tokenStorage.clear();
      forceLogoutListeners.forEach((fn) => fn());
    } else {
      throw new ApiError("network_error", "Không thể kết nối máy chủ, kiểm tra mạng và thử lại.");
    }
  }

  if (!resp.ok) {
    const err = await toApiError(resp);
    if (resp.status === 503 && err.code === "maintenance") signalMaintenance();
    throw err;
  }
  if (resp.status === 204) return null;
  try {
    const data = (await resp.json()) as { result?: unknown };
    return data.result ?? null;
  } catch {
    return null;
  }
}

/** Endpoint trả dữ liệu. Giữ hành vi cũ: thiếu dữ liệu vẫn trả null lúc chạy. */
export async function api<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  return (await request(path, opts)) as T;
}

/** Endpoint có thể không có dữ liệu (vd GET /reviews/me khi chưa đánh giá). */
export async function apiNullable<T>(path: string, opts: RequestOptions = {}): Promise<T | null> {
  return (await request(path, opts)) as T | null;
}

/** Endpoint không trả dữ liệu (xoá, đăng xuất, gửi OTP...). */
export async function apiVoid(path: string, opts: RequestOptions = {}): Promise<void> {
  await request(path, opts);
}
