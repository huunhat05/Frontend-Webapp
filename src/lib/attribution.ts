// Nguồn quảng cáo (first-touch): link chiến dịch → landing → webapp mang theo
// utm_* + sc (mã lượt click). Lưu lại lần đầu thấy, giữ 30 ngày, gửi kèm khi
// đăng ký / đăng nhập Google để admin biết người dùng đến từ nền tảng nào.

import { prefs } from "./api/tokens";

const KEY = "snaf_attribution";
const TTL = 30 * 86_400_000;
const MAX = 100;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface Attribution {
  clickId: string | null;
  source: string | null;
  medium: string | null;
  campaign: string | null;
}

interface Stored extends Attribution {
  savedAt: number;
}

const clean = (v: string | null) => (v ? v.trim().slice(0, MAX) || null : null);

function read(): Stored | null {
  try {
    const raw = prefs.get(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Stored;
    if (!s.savedAt || Date.now() - s.savedAt > TTL) {
      prefs.remove(KEY);
      return null;
    }
    return s;
  } catch {
    return null;
  }
}

/** Gọi 1 lần khi app mở: URL có utm_* / sc → lưu (giữ nguồn đầu tiên còn hạn). */
export function captureAttribution() {
  if (typeof window === "undefined" || read()) return;
  const q = new URLSearchParams(window.location.search);
  const sc = q.get("sc");
  const a: Attribution = {
    clickId: sc && UUID.test(sc) ? sc : null,
    source: clean(q.get("utm_source")),
    medium: clean(q.get("utm_medium")),
    campaign: clean(q.get("utm_campaign")),
  };
  if (!a.clickId && !a.source && !a.campaign) return;
  prefs.set(KEY, JSON.stringify({ ...a, savedAt: Date.now() } satisfies Stored));
}

/** Nguồn để gửi kèm đăng ký; undefined khi không có (backend bỏ qua). */
export function pendingAttribution(): Attribution | undefined {
  const s = read();
  if (!s) return undefined;
  return { clickId: s.clickId, source: s.source, medium: s.medium, campaign: s.campaign };
}

/** Đã tạo tài khoản → nguồn đã gắn, không gửi lại. */
export function clearAttribution() {
  prefs.remove(KEY);
}
