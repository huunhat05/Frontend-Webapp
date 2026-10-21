// Lưu đơn thanh toán đang chờ để khôi phục khi reload trang (port
// pending_checkout_store.dart). Trên web còn là cách chuyển CheckoutSession
// từ màn Thanh toán sang màn Chờ thanh toán (Flutter dùng `extra`). Mọi lỗi
// storage đều bị nuốt — đây chỉ là tiện ích, không được làm hỏng luồng.

import { localDeadline, parseCheckout, type CheckoutSession } from "@/lib/api/models";

const KEY = "pending_checkout_v1";

/** Quá hạn local + khoảng này thì coi như đơn đã chết, không khôi phục. */
export const STALE_GRACE_MS = 2 * 60 * 1000;

function read(): CheckoutSession | null {
  const raw = window.localStorage.getItem(KEY);
  if (raw == null) return null;
  try {
    const j = JSON.parse(raw);
    if (!j || typeof j.id !== "string" || !j.id) return null;
    return parseCheckout(j);
  } catch {
    return null;
  }
}

export const PendingCheckoutStore = {
  save(session: CheckoutSession) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(session));
    } catch {}
  },

  clear(id?: string) {
    try {
      if (id != null) {
        const cur = read();
        if (cur && cur.id !== id) return;
      }
      window.localStorage.removeItem(KEY);
    } catch {}
  },

  /** Trả về đơn còn có thể còn sống, hoặc null (không có / hỏng / quá cũ). */
  load(): CheckoutSession | null {
    try {
      const s = read();
      if (!s) return null;
      if (Date.now() > localDeadline(s).getTime() + STALE_GRACE_MS) {
        window.localStorage.removeItem(KEY);
        return null;
      }
      return s;
    } catch {
      return null;
    }
  },
};
