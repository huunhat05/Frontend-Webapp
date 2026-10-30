// Lưu token phiên đăng nhập trong localStorage (cùng key với bản Flutter để dễ
// đối chiếu). Mọi truy cập storage đều bọc try/catch: trình duyệt chặn storage
// (chế độ riêng tư, cookie bị tắt) thì coi như chưa đăng nhập.

const ACCESS = "snaf_access_token";
const REFRESH = "snaf_refresh_token";
const EMAIL = "snaf_user_email";

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Không ghi được → phiên chỉ sống tới khi tải lại trang.
  }
}

function remove(key: string) {
  try {
    window.localStorage.removeItem(key);
  } catch {}
}

export const tokenStorage = {
  accessToken: () => read(ACCESS),
  refreshToken: () => read(REFRESH),
  email: () => read(EMAIL),
  hasToken: () => !!read(ACCESS),
  saveTokens(accessToken: string, refreshToken: string) {
    write(ACCESS, accessToken);
    write(REFRESH, refreshToken);
  },
  saveEmail: (email: string) => write(EMAIL, email),
  /** `sub` của access token — chỉ để phân vùng dữ liệu cục bộ theo tài khoản, quyền vẫn do server kiểm. */
  accountId(): string | null {
    try {
      const payload = read(ACCESS)?.split(".")[1];
      if (!payload) return null;
      const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
      const sub = (JSON.parse(json) as { sub?: unknown }).sub;
      return typeof sub === "string" && sub ? sub : null;
    } catch {
      return null;
    }
  },
  clear() {
    remove(ACCESS);
    remove(REFRESH);
    remove(EMAIL);
  },
};

/** Đọc/ghi giá trị nhỏ khác (onboarding, thông báo đã ẩn...). */
export const prefs = {
  get: read,
  set: write,
  remove,
};
