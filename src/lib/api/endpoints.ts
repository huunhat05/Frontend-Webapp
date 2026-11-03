// Các lời gọi backend — port từ lib/data/repositories của app Flutter. Chỉ
// gọi API hiện có của backend, không thêm endpoint mới.

import { api, apiNullable, apiVoid, ApiError } from "./client";
import { tokenStorage } from "./tokens";
import {
  type BillingCycle,
  type CheckoutStatus,
  type MealFlag,
  type MealItemInput,
  type MealType,
  type PaymentMethod,
  type ProfileUpdateInput,
  type SendCoachMessageResult,
  type WeightLogEntry,
  parseAnalysis,
  parseAppStatus,
  parseCheckout,
  parseCoachMessage,
  parseCoachPage,
  parseDay,
  parseEntitlements,
  parsePlanPricing,
  parseFrequentFood,
  parseHome,
  parseMeal,
  parseMonth,
  parseProfile,
  parseReview,
  parseReviewImage,
  parseScore,
  parseSuggestions,
} from "./models";
import { formatApiDate, formatApiMonth } from "../format";
import { clearAttribution, pendingAttribution } from "../attribution";

interface TokenResult {
  accessToken: string;
  refreshToken: string;
}

// ── Auth ────────────────────────────────────────────────────────────────────

export const authApi = {
  async register(email: string, password: string, extra: { fullName?: string; dob?: string; gender?: string } = {}) {
    // Tài khoản được tạo ngay ở bước này (chờ OTP) → gắn nguồn quảng cáo tại đây.
    await apiVoid("/auth/register", {
      method: "POST",
      body: { email, password, ...extra, attribution: pendingAttribution() },
    });
    clearAttribution();
  },
  verifyOtp: (email: string, otp: string) => apiVoid("/auth/verify-otp", { method: "POST", body: { email, otp } }),
  resendOtp: (email: string) => apiVoid("/auth/resend-otp", { method: "POST", body: { email } }),
  async login(email: string, password: string) {
    // Tài khoản cũ đăng nhập sau khi bấm link chiến dịch → gắn nguồn để tính "người dùng cũ quay lại".
    const r = await api<TokenResult>("/auth/login", {
      method: "POST",
      body: { email, password, attribution: pendingAttribution() },
    });
    clearAttribution();
    tokenStorage.saveTokens(r.accessToken, r.refreshToken);
    tokenStorage.saveEmail(email);
  },
  /** Đổi Google ID token (từ Google Identity Services) lấy token backend. */
  async loginWithGoogle(idToken: string, email: string | null) {
    const r = await api<TokenResult>("/auth/google", {
      method: "POST",
      body: { idToken, attribution: pendingAttribution() },
    });
    clearAttribution();
    tokenStorage.saveTokens(r.accessToken, r.refreshToken);
    if (email) tokenStorage.saveEmail(email);
  },
  forgotPassword: (email: string) => apiVoid("/auth/forgot-password", { method: "POST", body: { email } }),
  resetPassword: (email: string, otp: string, newPassword: string) =>
    apiVoid("/auth/reset-password", { method: "POST", body: { email, otp, newPassword } }),
  changePassword: (currentPassword: string, newPassword: string) =>
    apiVoid("/auth/change-password", { method: "POST", body: { currentPassword, newPassword } }),
  /** Best-effort: lỗi mạng vẫn xoá token cục bộ. */
  async logout() {
    const refreshToken = tokenStorage.refreshToken();
    if (refreshToken) {
      try {
        await apiVoid("/auth/logout", { method: "POST", body: { refreshToken } });
      } catch {}
    }
    tokenStorage.clear();
  },
};

// ── App status ──────────────────────────────────────────────────────────────

export const appStatusApi = {
  fetch: async () => parseAppStatus(await api("/app/status")),
};

// ── Profile ─────────────────────────────────────────────────────────────────

export const profileApi = {
  get: async () => parseProfile(await api("/profile")),
  update: async (input: ProfileUpdateInput) => parseProfile(await api("/profile", { method: "PUT", body: input })),
  updateWeight: (date: Date, weightKg: number) =>
    api<WeightLogEntry>(`/weights/${formatApiDate(date)}`, { method: "PUT", body: { weightKg } }),
};

// ── Home ────────────────────────────────────────────────────────────────────

export const homeApi = {
  summary: async (today: Date) => parseHome(await api("/home", { query: { date: formatApiDate(today) } })),
};

// ── Nutrition / meals ───────────────────────────────────────────────────────

export interface AddMealInput {
  date: Date;
  mealType: MealType;
  eatenTime?: string;
  note?: string;
  items: MealItemInput[];
  source?: string;
  imageKey?: string;
  flags?: MealFlag[];
  aiQuality?: number;
  /** Xem lib/mealSave.ts — backend cũ bỏ qua header này. */
  idempotencyKey?: string;
}

export const nutritionApi = {
  day: async (date: Date) => parseDay(await api("/nutrition", { query: { date: formatApiDate(date) } })),
  month: async (month: Date) => parseMonth(await api("/nutrition/month", { query: { month: formatApiMonth(month) } })),
  async analyzeImage(image: Blob, opts: { note?: string; mealType?: MealType } = {}) {
    const form = new FormData();
    form.append("image", image, `meal_${Date.now()}.jpg`);
    if (opts.note?.trim()) form.append("note", opts.note.trim());
    if (opts.mealType) form.append("mealType", opts.mealType);
    return parseAnalysis(await api("/meals/analyze", { method: "POST", body: form, timeoutMs: 75000 }));
  },
  async scoreMeal(mealType: MealType, items: MealItemInput[], flags?: MealFlag[], aiQuality?: number) {
    const r = await apiNullable("/meals/score", {
      method: "POST",
      body: { mealType, items, ...(flags ? { flags } : {}), ...(aiQuality != null ? { aiQuality } : {}) },
    });
    return r ? parseScore(r) : null;
  },
  /** Món ăn hay ghi trong 60 ngày gần nhất (≥ 2 lần), để ghi lại bằng 1 chạm. */
  async frequent(limit = 6) {
    const r = await apiNullable("/meals/frequent", { query: { limit } });
    return Array.isArray(r) ? r.map(parseFrequentFood) : [];
  },
  async suggestions(date: Date, mealType?: MealType | null, refresh = false) {
    return parseSuggestions(
      await api("/nutrition/suggestions", {
        query: { date: formatApiDate(date), mealType: mealType ?? undefined, refresh: refresh || undefined },
        timeoutMs: 60000,
      }),
    );
  },
  async addMealItems(input: AddMealInput) {
    return parseMeal(
      await api("/meals", {
        method: "POST",
        headers: input.idempotencyKey ? { "Idempotency-Key": input.idempotencyKey } : undefined,
        body: {
          date: formatApiDate(input.date),
          mealType: input.mealType,
          ...(input.eatenTime != null ? { eatenTime: input.eatenTime } : {}),
          ...(input.note != null ? { note: input.note } : {}),
          ...(input.source != null ? { source: input.source } : {}),
          ...(input.imageKey != null ? { imageKey: input.imageKey } : {}),
          ...(input.flags?.length ? { flags: input.flags } : {}),
          ...(input.aiQuality != null ? { aiQuality: input.aiQuality } : {}),
          items: input.items,
        },
      }),
    );
  },
  updateMeal: async (mealId: string, eatenTime: string | null, note: string | null) =>
    parseMeal(await api(`/meals/${mealId}`, { method: "PATCH", body: { eatenTime, note } })),
  updateMealItem: async (mealId: string, itemId: string, item: MealItemInput) =>
    parseMeal(await api(`/meals/${mealId}/items/${itemId}`, { method: "PUT", body: item })),
  deleteMealItem: async (mealId: string, itemId: string) =>
    parseMeal(await api(`/meals/${mealId}/items/${itemId}`, { method: "DELETE" })),
  deleteMeal: (mealId: string) => apiVoid(`/meals/${mealId}`, { method: "DELETE" }),
};

// ── Coach ───────────────────────────────────────────────────────────────────

export const coachApi = {
  messages: async (before?: string, limit = 30) =>
    parseCoachPage(await api("/coach/messages", { query: { limit, before } })),
  async send(content: string): Promise<SendCoachMessageResult> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const r = await api<any>("/coach/messages", { method: "POST", body: { content }, timeoutMs: 60000 });
    return {
      userMessage: parseCoachMessage(r.userMessage),
      assistantMessage: parseCoachMessage(r.assistantMessage),
      remainingToday: typeof r.remainingToday === "number" ? r.remainingToday : 0,
    };
  },
  clear: () => apiVoid("/coach/messages", { method: "DELETE" }),
};

// ── Subscription / billing ──────────────────────────────────────────────────

export const billingUnavailable = new ApiError(
  "billing_unavailable",
  "Thanh toán online sắp ra mắt, bạn vui lòng quay lại sau nhé.",
);

function toCheckoutStatus(r: { status?: string } | null): CheckoutStatus {
  const s = r?.status;
  return (s === "PAID" || s === "EXPIRED" || s === "CANCELED" ? s : "PENDING") as CheckoutStatus;
}

async function billing<T>(call: () => Promise<T>): Promise<T> {
  try {
    return await call();
  } catch (e) {
    if (e instanceof ApiError && (e.code === "api_not_found" || e.code === "resource_not_found")) {
      throw billingUnavailable;
    }
    throw e;
  }
}

export const subscriptionApi = {
  entitlements: async () => parseEntitlements(await api("/me/entitlements")),
  plans: async () => parsePlanPricing(await api("/billing/plans")),
  createCheckout: (cycle: BillingCycle, method: PaymentMethod) =>
    billing(async () => parseCheckout(await api("/billing/checkout", { method: "POST", body: { cycle, method } }))),
  checkoutStatus: (id: string) =>
    billing(async () => toCheckoutStatus(await api<{ status?: string }>(`/billing/checkout/${id}`))),
  /** Trả trạng thái SAU khi huỷ: đơn vừa được thanh toán thì là PAID, không phải CANCELED. */
  cancelCheckout: (id: string) =>
    billing(async () => toCheckoutStatus(await api<{ status?: string }>(`/billing/checkout/${id}`, { method: "DELETE" }))),
};

// ── Đánh giá app ────────────────────────────────────────────────────────────

export const reviewApi = {
  mine: async () => parseReview(await apiNullable("/reviews/me")),
  /** Upload 1 ảnh tạm (key tmp/...) — chỉ gắn vào đánh giá khi gửi kèm imageKeys. */
  async uploadImage(image: Blob) {
    const form = new FormData();
    form.append("image", image, `review_${Date.now()}.jpg`);
    const r = parseReviewImage(await apiNullable("/reviews/me/images", { method: "POST", body: form, timeoutMs: 45000 }));
    if (!r) throw new ApiError("unknown_error", "Không tải được ảnh lên, vui lòng thử lại.");
    return r;
  },
  /** Mỗi tài khoản 1 đánh giá — gửi lại là ghi đè. imageKeys là danh sách ảnh cuối cùng (≤ 3). */
  submit: async (rating: number, comment: string, appVersion: string, imageKeys: string[]) =>
    parseReview(
      await apiNullable("/reviews/me", {
        method: "PUT",
        body: { rating, comment: comment.trim() || null, appVersion, platform: "web", imageKeys },
      }),
    ),
};
