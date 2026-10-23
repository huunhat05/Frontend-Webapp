// Khi nào tự hỏi đánh giá: sau khoảnh khắc tích cực (lưu bữa ăn bằng AI), chỉ
// với người đã dùng vài ngày, bỏ qua thì 30 ngày sau mới hỏi lại, đã đánh giá
// thì thôi hẳn. Trạng thái lưu trên máy theo từng email — không cần API riêng.

import { create } from "zustand";
import { prefs, tokenStorage } from "./api/tokens";

const MIN_SAVES = 3;
const MIN_DAYS_SINCE_FIRST_USE = 2;
const SNOOZE_DAYS = 30;
const DAY = 86_400_000;

interface PromptState {
  firstUseAt: number;
  saves: number;
  lastPromptAt: number;
  reviewed: boolean;
}

const currentEmail = () => tokenStorage.email() ?? "anon";
const key = (email: string) => `snaf_review_prompt:${email}`;

function load(email = currentEmail()): PromptState {
  try {
    const raw = prefs.get(key(email));
    if (raw) return { firstUseAt: Date.now(), saves: 0, lastPromptAt: 0, reviewed: false, ...JSON.parse(raw) };
  } catch {}
  return { firstUseAt: Date.now(), saves: 0, lastPromptAt: 0, reviewed: false };
}

function save(s: PromptState, email = currentEmail()) {
  prefs.set(key(email), JSON.stringify(s));
}

function eligible(s: PromptState) {
  const now = Date.now();
  return (
    !s.reviewed &&
    s.saves >= MIN_SAVES &&
    now - s.firstUseAt >= MIN_DAYS_SINCE_FIRST_USE * DAY &&
    now - s.lastPromptAt >= SNOOZE_DAYS * DAY
  );
}

/** Cờ "đến lúc hỏi" — ReviewPromptHost mở sheet khi người dùng về trang chủ. */
export const useReviewPromptDue = create<{ due: boolean }>(() => ({ due: false }));

/** Gọi sau khi lưu bữa ăn thành công. */
export function recordMealSaved() {
  const s = load();
  s.saves += 1;
  save(s);
  if (eligible(s)) useReviewPromptDue.setState({ due: true });
}

/** Kiểm tra lại theo tài khoản hiện tại ngay trước khi mời (phòng đổi tài khoản). */
export const isReviewPromptEligible = () => eligible(load());

/** Đăng xuất / đổi tài khoản → bỏ cờ của người trước. */
export function resetReviewPrompt() {
  useReviewPromptDue.setState({ due: false });
}

/** Đã hiện lời mời (dù bấm "Để sau" hay đóng) → hoãn 30 ngày. */
export function markPrompted() {
  const s = load();
  s.lastPromptAt = Date.now();
  save(s);
  useReviewPromptDue.setState({ due: false });
}

/** Email đang đăng nhập — chốt trước lời gọi mạng để không ghi nhầm sang tài khoản khác. */
export { currentEmail as reviewPromptEmail };

/** Đã gửi đánh giá (hoặc server báo đã có) → không tự hỏi nữa. */
export function markReviewed(email = currentEmail()) {
  const s = load(email);
  s.reviewed = true;
  save(s, email);
  useReviewPromptDue.setState({ due: false });
}
