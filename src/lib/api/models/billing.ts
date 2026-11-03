// Gói Pro / thanh toán / quota.
import { num, numOrNull, str, strOrNull, arr, oneOf, type Json } from "./common";

export interface Quota {
  limit: number;
  used: number;
  remaining: number;
}

const parseQuota = (j: Json): Quota => ({
  limit: num(j?.limit),
  used: num(j?.used),
  remaining: num(j?.remaining),
});

export const quotaExhausted = (q: Quota) => q.remaining <= 0;

export interface Entitlements {
  plan: "FREE" | "PRO";
  source: "ADMIN" | "PAYMENT" | null;
  expiresAt: string | null;
  photoAnalysis: Quota;
  suggestion: Quota;
  coach: Quota;
  historyDays: number;
  coachHistoryDays: number;
}

export const parseEntitlements = (j: Json): Entitlements => ({
  plan: j.plan === "PRO" ? "PRO" : "FREE",
  source: oneOf(["ADMIN", "PAYMENT"] as const, j.source),
  expiresAt: strOrNull(j.expiresAt),
  photoAnalysis: parseQuota(j.photoAnalysis),
  suggestion: parseQuota(j.suggestion),
  coach: parseQuota(j.coach),
  historyDays: num(j.historyDays),
  coachHistoryDays: num(j.coachHistoryDays),
});

export const isPro = (e: Entitlements | null | undefined) => e?.plan === "PRO";

/** Ngày cũ nhất được xem (historyDays ≤ 0 = không giới hạn → null). */
export function oldestViewableDate(e: Entitlements): Date | null {
  if (e.historyDays <= 0) return null;
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() - (e.historyDays - 1));
}

export function canViewDate(e: Entitlements, date: Date): boolean {
  const oldest = oldestViewableDate(e);
  if (!oldest) return true;
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()) >= oldest;
}

export type BillingCycle = "MONTHLY" | "YEARLY";
export const BILLING: Record<BillingCycle, { price: number; months: number; label: string; periodLabel: string }> = {
  MONTHLY: { price: 69000, months: 1, label: "Gói tháng", periodLabel: "/tháng" },
  YEARLY: { price: 559000, months: 12, label: "Gói năm", periodLabel: "/năm" },
};
export const perMonth = (c: BillingCycle) => Math.round(BILLING[c].price / BILLING[c].months);
export function savePercent(c: BillingCycle) {
  const full = BILLING.MONTHLY.price * BILLING[c].months;
  return Math.round(((full - BILLING[c].price) * 100) / full);
}

/** Giá 1 gói theo từng user (GET /billing/plans) — server quyết định, có thể đang giảm giá. */
export interface PlanPrice {
  cycle: BillingCycle;
  amount: number;
  originalAmount: number;
  discountPercent: number;
  promoLabel: string | null;
}

export interface PlanPricing {
  plans: Record<BillingCycle, PlanPrice>;
  /** % giảm lần nạp đầu (gói tháng) nếu user đủ điều kiện và admin đang bật; null = không có. */
  firstPurchaseDiscountPercent: number | null;
}

const fallbackPlan = (cycle: BillingCycle): PlanPrice => ({
  cycle,
  amount: BILLING[cycle].price,
  originalAmount: BILLING[cycle].price,
  discountPercent: 0,
  promoLabel: null,
});

/** Giá niêm yết — dùng khi chưa tải được /billing/plans (backend cũ, mất mạng). */
export const FALLBACK_PRICING: PlanPricing = {
  plans: { MONTHLY: fallbackPlan("MONTHLY"), YEARLY: fallbackPlan("YEARLY") },
  firstPurchaseDiscountPercent: null,
};

export function parsePlanPricing(j: Json): PlanPricing {
  const plans = { ...FALLBACK_PRICING.plans };
  for (const p of arr(j?.plans)) {
    const cycle = oneOf(["MONTHLY", "YEARLY"] as const, p?.cycle);
    if (!cycle) continue;
    const amount = num(p.amount, BILLING[cycle].price);
    plans[cycle] = {
      cycle,
      amount,
      originalAmount: num(p.originalAmount, amount),
      discountPercent: num(p.discountPercent),
      promoLabel: strOrNull(p.promoLabel),
    };
  }
  const pct = numOrNull(j?.firstPurchaseDiscountPercent);
  return { plans, firstPurchaseDiscountPercent: pct != null && pct > 0 ? pct : null };
}

/** Giá/tháng của gói năm theo giá thực trả. */
export const perMonthOf = (p: PlanPrice) => Math.round(p.amount / BILLING[p.cycle].months);

export type PaymentMethod = "BANK_QR" | "MOMO" | "VNPAY";
export const PAYMENT_METHOD: Record<PaymentMethod, { title: string; subtitle: string; showsQr: boolean }> = {
  BANK_QR: {
    title: "Chuyển khoản QR",
    subtitle: "Quét VietQR bằng app ngân hàng bất kỳ, xác nhận tự động",
    showsQr: true,
  },
  MOMO: { title: "Ví MoMo", subtitle: "Thanh toán bằng ví MoMo", showsQr: false },
  VNPAY: { title: "VNPay", subtitle: "Thẻ ATM, Visa/Master hoặc QR VNPay", showsQr: false },
};
export const AVAILABLE_PAYMENT_METHODS: PaymentMethod[] = ["BANK_QR"];

export type CheckoutStatus = "PENDING" | "PAID" | "EXPIRED" | "CANCELED";

export interface CheckoutSession {
  id: string;
  cycle: BillingCycle;
  method: PaymentMethod;
  amount: number;
  /** Giá gốc trước ưu đãi (= amount nếu không giảm). */
  originalAmount: number;
  discountPercent: number;
  expiresAt: string;
  expiresInSeconds: number | null;
  serverTime: string | null;
  /** Thời điểm client nhận (ISO) — để tính hạn theo đồng hồ máy. */
  receivedAt: string;
  qrPayload: string | null;
  qrImageUrl: string | null;
  redirectUrl: string | null;
  bankName: string | null;
  accountNumber: string | null;
  accountName: string | null;
  transferNote: string | null;
}

export const parseCheckout = (j: Json): CheckoutSession => ({
  id: str(j.id),
  cycle: j.cycle === "YEARLY" ? "YEARLY" : "MONTHLY",
  method: oneOf(["BANK_QR", "MOMO", "VNPAY"] as const, j.method) ?? "BANK_QR",
  amount: num(j.amount),
  originalAmount: num(j.originalAmount, num(j.amount)),
  discountPercent: num(j.discountPercent),
  expiresAt: str(j.expiresAt),
  expiresInSeconds: numOrNull(j.expiresInSeconds),
  serverTime: strOrNull(j.serverTime),
  receivedAt: strOrNull(j.receivedAt) ?? new Date().toISOString(),
  qrPayload: strOrNull(j.qrPayload),
  qrImageUrl: strOrNull(j.qrImageUrl),
  redirectUrl: strOrNull(j.redirectUrl),
  bankName: strOrNull(j.bankName),
  accountNumber: strOrNull(j.accountNumber),
  accountName: strOrNull(j.accountName),
  transferNote: strOrNull(j.transferNote),
});

/** Hạn thanh toán theo đồng hồ máy (bù lệch giờ máy/server). */
export function localDeadline(s: CheckoutSession): Date {
  const received = new Date(s.receivedAt).getTime();
  if (s.expiresInSeconds != null) return new Date(received + s.expiresInSeconds * 1000);
  if (s.serverTime) {
    return new Date(received + (new Date(s.expiresAt).getTime() - new Date(s.serverTime).getTime()));
  }
  return new Date(s.expiresAt);
}
