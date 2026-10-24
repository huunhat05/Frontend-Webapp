// Kiểu dữ liệu + hàm chuẩn hoá JSON từ backend — port 1-1 từ lib/data/models
// của app Flutter (giữ đúng giá trị mặc định khi field thiếu/null). Ngày dạng
// "yyyy-MM-dd" giữ là chuỗi; dùng helper trong lib/format/date.ts để đổi.

/* eslint-disable @typescript-eslint/no-explicit-any */
type Json = any;

const num = (v: Json, d = 0): number => (typeof v === "number" ? v : d);
const numOrNull = (v: Json): number | null => (typeof v === "number" ? v : null);
const str = (v: Json, d = ""): string => (typeof v === "string" ? v : d);
const strOrNull = (v: Json): string | null => (typeof v === "string" ? v : null);
const bool = (v: Json, d = false): boolean => (typeof v === "boolean" ? v : d);
const arr = (v: Json): Json[] => (Array.isArray(v) ? v : []);
const oneOf = <T extends string>(values: readonly T[], v: Json): T | null =>
  values.includes(v) ? (v as T) : null;

// ── Profile ─────────────────────────────────────────────────────────────────

export const GENDERS = ["MALE", "FEMALE", "OTHER"] as const;
export type Gender = (typeof GENDERS)[number];
export const GENDER_LABEL: Record<Gender, string> = { MALE: "Nam", FEMALE: "Nữ", OTHER: "Khác" };

export const ACTIVITY_LEVELS = ["SEDENTARY", "LIGHT", "MODERATE", "ACTIVE", "VERY_ACTIVE"] as const;
export type ActivityLevel = (typeof ACTIVITY_LEVELS)[number];
export const ACTIVITY_LABEL: Record<ActivityLevel, string> = {
  SEDENTARY: "Ít vận động",
  LIGHT: "Vận động nhẹ",
  MODERATE: "Vừa phải",
  ACTIVE: "Năng động",
  VERY_ACTIVE: "Rất năng động",
};

export const GOALS = ["LOSE", "MAINTAIN", "GAIN"] as const;
export type Goal = (typeof GOALS)[number];
export const GOAL_LABEL: Record<Goal, string> = { LOSE: "Giảm cân", MAINTAIN: "Giữ cân", GAIN: "Tăng cân" };

export interface NutritionTargets {
  calories: number;
  proteinG: number;
  fatG: number;
  carbsG: number;
}

export const parseTargets = (j: Json): NutritionTargets | null =>
  j ? { calories: num(j.calories), proteinG: num(j.proteinG), fatG: num(j.fatG), carbsG: num(j.carbsG) } : null;

export interface HealthProfile {
  fullName: string | null;
  email: string;
  dob: string | null;
  age: number | null;
  gender: Gender | null;
  heightCm: number | null;
  weightKg: number | null;
  activityLevel: ActivityLevel | null;
  goal: Goal | null;
  targetWeightKg: number | null;
  completed: boolean;
  targets: NutritionTargets | null;
}

export const parseProfile = (j: Json): HealthProfile => ({
  fullName: strOrNull(j.fullName),
  email: str(j.email),
  dob: strOrNull(j.dob),
  age: numOrNull(j.age),
  gender: oneOf(GENDERS, j.gender),
  heightCm: numOrNull(j.heightCm),
  weightKg: numOrNull(j.weightKg),
  activityLevel: oneOf(ACTIVITY_LEVELS, j.activityLevel),
  goal: oneOf(GOALS, j.goal),
  targetWeightKg: numOrNull(j.targetWeightKg),
  completed: bool(j.completed),
  targets: parseTargets(j.targets),
});

export interface ProfileUpdateInput {
  fullName?: string;
  dob: string;
  gender: Gender;
  heightCm: number;
  weightKg: number;
  activityLevel: ActivityLevel;
  goal: Goal;
  targetWeightKg: number | null;
}

export interface WeightLogEntry {
  date: string;
  weightKg: number;
}

// ── Entitlements / billing ──────────────────────────────────────────────────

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

// ── Meals / nutrition ───────────────────────────────────────────────────────

export const MEAL_TYPES = ["BREAKFAST", "LUNCH", "DINNER", "SNACK"] as const;
export type MealType = (typeof MEAL_TYPES)[number];
export const MEAL_NAME: Record<MealType, string> = {
  BREAKFAST: "Bữa sáng",
  LUNCH: "Bữa trưa",
  DINNER: "Bữa tối",
  SNACK: "Bữa phụ",
};
const mealTypeOrNull = (v: Json) => oneOf(MEAL_TYPES, v);

export const MEAL_FLAGS = {
  VEGETABLES: { label: "Nhiều rau", positive: true },
  LEAN_PROTEIN: { label: "Đạm nạc", positive: true },
  WHOLE_GRAIN: { label: "Ngũ cốc nguyên hạt", positive: true },
  FRUIT: { label: "Trái cây", positive: true },
  FRIED: { label: "Chiên rán", positive: false },
  HIGH_SUGAR: { label: "Nhiều đường", positive: false },
  SUGARY_DRINK: { label: "Đồ uống ngọt", positive: false },
  PROCESSED_MEAT: { label: "Thịt chế biến", positive: false },
  HIGH_SODIUM: { label: "Nhiều muối", positive: false },
} as const;
export type MealFlag = keyof typeof MEAL_FLAGS;

export type MealGrade = "A" | "B" | "C" | "D" | "F";

export interface MealScoreBreakdownItem {
  key: string;
  label: string;
  points: number;
  max: number;
}

export interface MealScore {
  value: number;
  grade: MealGrade;
  breakdown: MealScoreBreakdownItem[];
  highlights: string[];
  improvements: string[];
  mealBudgetCalories: number | null;
  qualitySource: string | null;
}

export const parseScore = (j: Json): MealScore => ({
  value: num(j.value),
  grade: oneOf(["A", "B", "C", "D", "F"] as const, j.grade) ?? "C",
  breakdown: arr(j.breakdown).map((b) => ({
    key: str(b.key),
    label: str(b.label),
    points: num(b.points),
    max: num(b.max),
  })),
  highlights: arr(j.highlights).map(String),
  improvements: arr(j.improvements).map(String),
  mealBudgetCalories: numOrNull(j.mealBudgetCalories),
  qualitySource: strOrNull(j.qualitySource),
});

export interface Macros {
  calories: number;
  proteinG: number;
  fatG: number;
  carbsG: number;
}

const parseMacros = (j: Json): Macros => ({
  calories: num(j?.calories),
  proteinG: num(j?.proteinG),
  fatG: num(j?.fatG),
  carbsG: num(j?.carbsG),
});

export const EMPTY_MACROS: Macros = { calories: 0, proteinG: 0, fatG: 0, carbsG: 0 };

export interface MealItem extends Macros {
  id: string;
  name: string;
  quantity: number | null;
  unit: string | null;
}

export interface MealItemInput extends Macros {
  name: string;
  quantity: number | null;
  unit: string | null;
}

export interface MealEntry extends Macros {
  id: string | null;
  type: MealType;
  name: string;
  time: string | null;
  isFilled: boolean;
  items: MealItem[];
  imageUrl: string | null;
  score: MealScore | null;
}

export function parseMeal(j: Json): MealEntry {
  const type = mealTypeOrNull(j.mealType) ?? "SNACK";
  const items: MealItem[] = arr(j.items).map((i) => ({
    id: str(i.id),
    name: str(i.name),
    quantity: numOrNull(i.quantity),
    unit: strOrNull(i.unit),
    ...parseMacros(i),
  }));
  return {
    id: strOrNull(j.id),
    type,
    name: MEAL_NAME[type],
    time: strOrNull(j.eatenTime),
    ...parseMacros(j.totals),
    isFilled: items.length > 0,
    items,
    imageUrl: strOrNull(j.imageUrl),
    score: j.score && typeof j.score === "object" ? parseScore(j.score) : null,
  };
}

export interface FoodAnalysisItem extends Macros {
  name: string;
  quantity: number | null;
  unit: string | null;
}

export interface FoodAnalysisResult {
  food: boolean;
  description: string;
  imageKey: string | null;
  items: FoodAnalysisItem[];
  flags: MealFlag[];
  comment: string | null;
  mealType: MealType | null;
  score: MealScore | null;
  /** 0..15 */
  quality: number | null;
}

export const parseAnalysis = (j: Json): FoodAnalysisResult => ({
  food: bool(j.food),
  description: str(j.description),
  imageKey: strOrNull(j.imageKey),
  items: arr(j.items).map((i) => ({
    name: str(i.name),
    quantity: numOrNull(i.quantity),
    unit: strOrNull(i.unit),
    ...parseMacros(i),
  })),
  flags: arr(j.flags).filter((f): f is MealFlag => typeof f === "string" && f in MEAL_FLAGS),
  comment: strOrNull(j.comment),
  mealType: mealTypeOrNull(j.mealType),
  score: j.score ? parseScore(j.score) : null,
  quality: typeof j.quality === "number" ? Math.min(15, Math.max(0, Math.trunc(j.quality))) : null,
});

/** Món hay ăn (GET /meals/frequent) — khẩu phần lấy theo lần ghi gần nhất. */
export interface FrequentFood extends MealItemInput {
  count: number;
  lastUsedAt: string;
}

export const parseFrequentFood = (j: Json): FrequentFood => ({
  ...parseMacros(j),
  name: str(j.name),
  quantity: numOrNull(j.quantity),
  unit: strOrNull(j.unit),
  count: num(j.count),
  lastUsedAt: str(j.lastUsedAt),
});

export interface NutritionDayData {
  date: string;
  summary: Macros;
  meals: MealEntry[];
  targets: NutritionTargets | null;
  weightKg: number | null;
}

export const parseDay = (j: Json): NutritionDayData => ({
  date: str(j.date),
  summary: parseMacros(j.totals),
  meals: arr(j.meals).map(parseMeal),
  targets: parseTargets(j.targets),
  weightKg: numOrNull(j.weightKg),
});

export interface MonthDaySummary {
  date: string;
  totals: Macros | null;
  mealCount: number;
  weightKg: number | null;
  locked: boolean;
}

export const dayHasData = (d: MonthDaySummary) => !d.locked && d.mealCount > 0;

export interface NutritionMonthData {
  /** "yyyy-MM" */
  month: string;
  targets: NutritionTargets | null;
  loggedDays: number;
  totals: Macros;
  average: Macros;
  days: MonthDaySummary[];
}

export const parseMonth = (j: Json): NutritionMonthData => ({
  month: str(j.month),
  targets: parseTargets(j.targets),
  loggedDays: num(j.loggedDays),
  totals: parseMacros(j.totals),
  average: parseMacros(j.average),
  days: arr(j.days).map((d) => ({
    date: str(d.date),
    totals: d.totals ? parseMacros(d.totals) : null,
    mealCount: num(d.mealCount),
    weightKg: numOrNull(d.weightKg),
    locked: bool(d.locked),
  })),
});

// ── Suggestions ─────────────────────────────────────────────────────────────

export interface NutritionSuggestion extends Macros {
  name: string;
  quantity: number | null;
  unit: string | null;
  reason: string;
}

export interface SuggestionsResult {
  date: string;
  mealType: MealType | null;
  remaining: Macros;
  summary: string;
  suggestions: NutritionSuggestion[];
  remainingToday: number;
  cached: boolean;
  loggedMealTypes: MealType[];
}

export const parseSuggestions = (j: Json): SuggestionsResult => ({
  date: str(j.date),
  mealType: mealTypeOrNull(j.mealType),
  remaining: parseMacros(j.remaining),
  summary: str(j.summary),
  suggestions: arr(j.suggestions).map((s) => ({
    name: str(s.name),
    quantity: numOrNull(s.quantity),
    unit: strOrNull(s.unit),
    ...parseMacros(s),
    reason: str(s.reason),
  })),
  remainingToday: num(j.remainingToday),
  cached: bool(j.cached),
  loggedMealTypes: arr(j.loggedMealTypes).map(mealTypeOrNull).filter((t): t is MealType => t !== null),
});

export const suggestionToInput = (s: NutritionSuggestion): MealItemInput => ({
  name: s.name,
  quantity: s.quantity,
  unit: s.unit,
  calories: s.calories,
  proteinG: s.proteinG,
  fatG: s.fatG,
  carbsG: s.carbsG,
});

// ── Home ────────────────────────────────────────────────────────────────────

export interface HomeMission {
  code: string;
  title: string;
  description: string;
  points: number;
  progress: number;
  target: number;
  unit: string;
  completed: boolean;
}

export interface HomeAchievement {
  code: string;
  title: string;
  description: string;
  progress: number;
  target: number;
  unlocked: boolean;
}

export type InsightTone = "positive" | "warning" | "info";

export interface HomeSummary {
  date: string;
  today: {
    totals: Macros;
    targets: NutritionTargets | null;
    loggedMealTypes: MealType[];
    weightLogged: boolean;
  };
  streak: { current: number; best: number; loggedToday: boolean };
  points: { total: number; today: number; todayMax: number };
  missions: HomeMission[];
  achievements: HomeAchievement[];
  insight: { tone: InsightTone; message: string; coachPrompt: string | null } | null;
}

export const parseHome = (j: Json): HomeSummary => {
  const t = j.today ?? {};
  const s = j.streak ?? {};
  const p = j.points ?? {};
  return {
    date: str(j.date),
    today: {
      totals: parseMacros(t.totals),
      targets: parseTargets(t.targets),
      loggedMealTypes: arr(t.loggedMealTypes).map(mealTypeOrNull).filter((x): x is MealType => x !== null),
      weightLogged: bool(t.weightLogged),
    },
    streak: { current: num(s.current), best: num(s.best), loggedToday: bool(s.loggedToday) },
    points: { total: num(p.total), today: num(p.today), todayMax: num(p.todayMax) },
    missions: arr(j.missions).map((m) => ({
      code: str(m.code),
      title: str(m.title),
      description: str(m.description),
      points: num(m.points),
      progress: num(m.progress),
      target: num(m.target),
      unit: str(m.unit),
      completed: bool(m.completed),
    })),
    achievements: arr(j.achievements).map((a) => ({
      code: str(a.code),
      title: str(a.title),
      description: str(a.description),
      progress: num(a.progress),
      target: num(a.target),
      unlocked: bool(a.unlocked),
    })),
    insight: j.insight
      ? {
          tone: j.insight.tone === "POSITIVE" ? "positive" : j.insight.tone === "WARNING" ? "warning" : "info",
          message: str(j.insight.message),
          coachPrompt: strOrNull(j.insight.coachPrompt),
        }
      : null,
  };
};

// ── Coach ───────────────────────────────────────────────────────────────────

export interface CoachMessage {
  id: string;
  role: "USER" | "ASSISTANT";
  content: string;
  createdAt: string;
  failed?: boolean;
  pending?: boolean;
}

export const parseCoachMessage = (j: Json): CoachMessage => ({
  id: str(j.id),
  role: j.role === "USER" ? "USER" : "ASSISTANT",
  content: str(j.content),
  createdAt: str(j.createdAt) || new Date().toISOString(),
});

export interface CoachMessagesPage {
  items: CoachMessage[];
  hasMore: boolean;
  remainingToday: number;
  dailyLimit: number;
  historyLocked: boolean;
}

export const parseCoachPage = (j: Json): CoachMessagesPage => ({
  items: arr(j.items).map(parseCoachMessage),
  hasMore: bool(j.hasMore),
  remainingToday: num(j.remainingToday),
  dailyLimit: num(j.dailyLimit),
  historyLocked: bool(j.historyLocked),
});

export interface SendCoachMessageResult {
  userMessage: CoachMessage;
  assistantMessage: CoachMessage;
  remainingToday: number;
}

// ── App status ──────────────────────────────────────────────────────────────

export interface AppStatus {
  maintenance: { active: boolean; message: string | null; allowLogin: boolean };
  update: {
    hasUpdate: boolean;
    forceUpdate: boolean;
    latestVersion: string;
    title: string;
    description: string;
    updateUrl: string;
  } | null;
  announcement: {
    hasAnnouncement: boolean;
    id: string | null;
    title: string | null;
    message: string | null;
    actionUrl: string | null;
  };
}

export const BENIGN_APP_STATUS: AppStatus = {
  maintenance: { active: false, message: null, allowLogin: false },
  update: null,
  announcement: { hasAnnouncement: false, id: null, title: null, message: null, actionUrl: null },
};

export const parseAppStatus = (j: Json): AppStatus => {
  if (!j) return BENIGN_APP_STATUS;
  const m = j.maintenance ?? {};
  const a = j.announcement ?? {};
  return {
    maintenance: { active: bool(m.active), message: strOrNull(m.message), allowLogin: bool(m.allowLogin) },
    update: j.update
      ? {
          hasUpdate: bool(j.update.hasUpdate),
          forceUpdate: bool(j.update.forceUpdate),
          latestVersion: str(j.update.latestVersion),
          title: str(j.update.title),
          description: str(j.update.description),
          updateUrl: str(j.update.updateUrl),
        }
      : null,
    announcement: {
      hasAnnouncement: bool(a.hasAnnouncement),
      id: strOrNull(a.id),
      title: strOrNull(a.title),
      message: strOrNull(a.message),
      actionUrl: strOrNull(a.actionUrl),
    },
  };
};

// ── Đánh giá app ────────────────────────────────────────────────────────────

export interface ReviewImage {
  key: string;
  /** URL xem có chữ ký (hết hạn ~60 phút); null khi server chưa bật lưu ảnh. */
  url: string | null;
}

export interface AppReview {
  rating: number;
  comment: string | null;
  images: ReviewImage[];
  updatedAt: string | null;
}

const parseReviewImage = (j: Json): ReviewImage | null =>
  j && typeof j.key === "string" ? { key: j.key, url: strOrNull(j.url) } : null;

/** GET /reviews/me trả result = null khi chưa đánh giá. */
export const parseReview = (j: Json): AppReview | null => {
  if (!j || typeof j.rating !== "number") return null;
  return {
    rating: num(j.rating),
    comment: strOrNull(j.comment),
    images: arr(j.images).map(parseReviewImage).filter((x): x is ReviewImage => x !== null),
    updatedAt: strOrNull(j.updatedAt),
  };
};

export { parseReviewImage };
