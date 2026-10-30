// Lưu đơn thanh toán đang chờ để khôi phục khi reload trang (port
// pending_checkout_store.dart). Trên web còn là cách chuyển CheckoutSession
// từ màn Thanh toán sang màn Chờ thanh toán (Flutter dùng `extra`). Mọi lỗi
// storage đều bị nuốt — đây chỉ là tiện ích, không được làm hỏng luồng.
//
// localStorage dùng chung cho mọi tài khoản trên trình duyệt → đơn lưu kèm
// accountId, tài khoản khác không đọc được. Bản ghi cũ chưa có accountId vẫn
// đọc được nhưng PaymentScreen luôn hỏi server (chỉ chủ đơn mới xem được
// trạng thái) trước khi hiện QR.

import { localDeadline, parseCheckout, type CheckoutSession } from "@/lib/api/models";

const KEY = "pending_checkout_v1";

/** Quá hạn local + khoảng này thì coi như đơn đã chết, không khôi phục. */
export const STALE_GRACE_MS = 2 * 60 * 1000;

function read(): { session: CheckoutSession; accountId?: string } | null {
  const raw = window.localStorage.getItem(KEY);
  if (raw == null) return null;
  try {
    const j = JSON.parse(raw);
    if (!j || typeof j.id !== "string" || !j.id) return null;
    return { session: parseCheckout(j), accountId: typeof j.accountId === "string" ? j.accountId : undefined };
  } catch {
    return null;
  }
}

export const PendingCheckoutStore = {
  save(session: CheckoutSession, accountId: string | null) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify({ ...session, ...(accountId ? { accountId } : {}) }));
    } catch {}
  },

  clear(id?: string) {
    try {
      if (id != null) {
        const cur = read();
        if (cur && cur.session.id !== id) return;
      }
      window.localStorage.removeItem(KEY);
    } catch {}
  },

  /** Trả về đơn còn có thể còn sống của [accountId], hoặc null (không có / của người khác / hỏng / quá cũ). */
  load(accountId: string | null): CheckoutSession | null {
    try {
      const cur = read();
      if (!cur) return null;
      if (cur.accountId && cur.accountId !== accountId) return null;
      const s = cur.session;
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
