// Logic thuần (không React) của trang chủ: lời chào theo ngữ cảnh, gợi ý bữa, dữ liệu tuần / cân nặng.
// Tách riêng để dễ đọc, dễ kiểm tra; mọi hàm nhận "bây giờ" qua tham số.

import { addDays, formatApiDate, formatInt, startOfDay } from "@/lib/format";
import { dayHasData, type HomeSummary, type MealEntry, type MealType, type MonthDaySummary } from "@/lib/api/models";

type Today = HomeSummary["today"];
type Streak = HomeSummary["streak"];

export const MAIN_MEALS: MealType[] = ["BREAKFAST", "LUNCH", "DINNER"];

// ── Bữa tiếp theo + gợi ý ───────────────────────────────────────────────────

/** Bữa nên ghi tiếp theo theo giờ hiện tại; null khi đã ghi đủ 3 bữa chính. */
export function nextMeal(logged: MealType[], hour: number): MealType | null {
  const byTime: MealType =
    hour >= 5 && hour < 10 ? "BREAKFAST" : hour >= 10 && hour < 14 ? "LUNCH" : hour >= 17 && hour < 22 ? "DINNER" : "SNACK";
  if (!logged.includes(byTime)) return byTime;
  const from = MAIN_MEALS.indexOf(byTime);
  for (let i = from < 0 ? 0 : from + 1; i < MAIN_MEALS.length; i++) {
    if (!logged.includes(MAIN_MEALS[i])) return MAIN_MEALS[i];
  }
  return MAIN_MEALS.every((m) => logged.includes(m)) ? null : MAIN_MEALS.find((m) => !logged.includes(m))!;
}

const round50 = (n: number) => Math.round(n / 50) * 50;

/** Calo còn lại; null khi chưa có mục tiêu. */
export function remainingKcal(today: Today): number | null {
  return today.targets ? today.targets.calories - today.totals.calories : null;
}

/** Macro đang hụt xa mục tiêu nhất (tỉ lệ thấp nhất) — chỉ trả về khi thật sự thiếu (<85%). */
export function mostBehindMacro(today: Today): "protein" | "carbs" | "fat" | null {
  const t = today.targets;
  if (!t) return null;
  const ratios: [("protein" | "carbs" | "fat"), number][] = [
    ["protein", t.proteinG > 0 ? today.totals.proteinG / t.proteinG : 1],
    ["carbs", t.carbsG > 0 ? today.totals.carbsG / t.carbsG : 1],
    ["fat", t.fatG > 0 ? today.totals.fatG / t.fatG : 1],
  ];
  ratios.sort((a, b) => a[1] - b[1]);
  return ratios[0][1] < 0.85 ? ratios[0][0] : null;
}

/** Câu hướng dẫn cho bữa tiếp theo — KHÔNG lặp lại tổng calo/protein đã có trong vòng tiến độ. */
export function mealGuidance(today: Today, meal: MealType | null): string {
  if (meal == null) return "Tuyệt vời! Còn ăn thêm gì thì ghi vào bữa phụ nhé.";
  const remaining = remainingKcal(today);
  if (remaining == null) return "Chụp món để Snaf tính calo và dinh dưỡng giúp bạn.";
  if (remaining <= 0) return "Đã đủ calo hôm nay, nếu đói hãy chọn món nhẹ.";

  const unloggedMains = MAIN_MEALS.filter((m) => !today.loggedMealTypes.includes(m)).length;
  // Bữa chính: chia đều phần còn lại cho các bữa chính chưa ghi. Bữa phụ: phần nhỏ, tối đa 300 kcal.
  const share =
    meal === "SNACK"
      ? Math.min(300, remaining * (unloggedMains > 0 ? 0.25 : 0.5))
      : remaining / Math.max(1, unloggedMains);
  const hint = mostBehindMacro(today) === "protein" ? ", ưu tiên món giàu đạm" : "";
  if (share < 100) return `Gợi ý dưới 100 kcal, chọn món nhẹ${hint}.`;
  const lo = round50(share * 0.85);
  const hi = Math.max(lo + 50, round50(share * 1.15));
  return `Gợi ý khoảng ${formatInt(lo)}–${formatInt(hi)} kcal${hint}.`;
}

// ── Lời chào theo ngữ cảnh ──────────────────────────────────────────────────

/** Một câu phụ dưới lời chào, ưu tiên từ trên xuống dưới. */
export function contextualGreeting(p: {
  hour: number;
  today: Today;
  streak: Streak;
}): string {
  const { hour, today, streak } = p;
  const logged = today.loggedMealTypes;
  const target = today.targets?.calories ?? 0;
  const eaten = today.totals.calories;
  const nothingLogged = !streak.loggedToday && logged.length === 0;

  // 1. Theo calo so với mục tiêu.
  if (target > 0) {
    if (eaten > target * 1.1) return "Hôm nay hơi vượt calo, các bữa sau chọn món nhẹ nhé";
    if (eaten >= target * 0.95) {
      return hour >= 17 ? "Hôm nay đủ calo rồi, tối nay ăn nhẹ thôi" : "Bạn đã đạt mục tiêu calo hôm nay, làm tốt lắm!";
    }
  }
  // 2. Chuỗi sắp đứt: tối rồi mà chưa ghi gì.
  if (nothingLogged && streak.current > 0 && hour >= 18) return `Ghi 1 bữa để giữ chuỗi ${streak.current} ngày`;
  // 3. Đến giờ một bữa chính mà chưa ghi.
  if (hour >= 5 && hour < 10 && !logged.includes("BREAKFAST")) return "Chào ngày mới, chụp bữa sáng nhé";
  if (hour >= 11 && hour < 14 && !logged.includes("LUNCH")) return "Sắp trưa rồi, chụp bữa trưa nhé";
  if (hour >= 17 && hour < 21 && !logged.includes("DINNER")) return "Đến giờ ăn tối rồi, chụp bữa tối nhé";
  // 4. Chưa ghi gì hôm nay.
  if (nothingLogged) {
    return streak.current > 0 ? `Ghi 1 bữa để giữ chuỗi ${streak.current} ngày` : "Ghi bữa đầu tiên để bắt đầu chuỗi ngày nhé";
  }
  // 5. Mặc định: khích lệ.
  return streak.current > 1 ? `Chuỗi ${streak.current} ngày rồi, cứ thế phát huy nhé!` : "Bạn đang đi đúng hướng, cứ thế phát huy nhé!";
}

// ── Dữ liệu theo ngày từ /nutrition/month ───────────────────────────────────

export type DayMap = Map<string, MonthDaySummary>;

/** Gộp các tháng đã tải thành một bảng tra theo "yyyy-MM-dd". */
export function buildDayMap(...months: ({ days: MonthDaySummary[] } | undefined)[]): DayMap {
  const map: DayMap = new Map();
  for (const m of months) for (const d of m?.days ?? []) map.set(d.date, d);
  return map;
}

const WEEKDAY_SHORT = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
const WEEKDAY_LONG = ["thứ Hai", "thứ Ba", "thứ Tư", "thứ Năm", "thứ Sáu", "thứ Bảy", "Chủ nhật"];

export interface WeekDot {
  label: string;
  longLabel: string;
  lit: boolean;
  isToday: boolean;
  isFuture: boolean;
}

/** 7 ngày Thứ Hai → Chủ nhật của tuần chứa `now`. Hôm nay sáng nếu đã ghi bữa (streak.loggedToday). */
export function weekDots(now: Date, days: DayMap, loggedToday: boolean): WeekDot[] {
  const today = startOfDay(now);
  const mondayOffset = (today.getDay() + 6) % 7; // T2 = 0 … CN = 6
  const monday = addDays(today, -mondayOffset);
  return WEEKDAY_SHORT.map((label, i) => {
    const d = addDays(monday, i);
    const isToday = i === mondayOffset;
    const day = days.get(formatApiDate(d));
    return {
      label,
      longLabel: WEEKDAY_LONG[i],
      isToday,
      isFuture: i > mondayOffset,
      lit: (day != null && dayHasData(day)) || (isToday && loggedToday),
    };
  });
}

/** Câu mô tả cho trình đọc màn hình. */
export function weekSummaryText(dots: WeekDot[]): string {
  const n = dots.filter((d) => d.lit).length;
  const parts = dots.map((d) => `${d.longLabel}${d.isToday ? " (hôm nay)" : ""}: ${d.lit ? "đã ghi" : d.isFuture ? "chưa tới" : "chưa ghi"}`);
  return `Tuần này đã ghi ${n} trên 7 ngày. ${parts.join(", ")}.`;
}

// ── Tổng kết tuần ───────────────────────────────────────────────────────────

export interface WeeklySummary {
  loggedDays: number;
  avgKcal: number;
  targetKcal: number | null;
  /** % thay đổi protein TB so với 7 ngày trước đó; null khi không đủ dữ liệu để so sánh. */
  proteinChangePct: number | null;
}

/** Chỉ hiện vào Chủ nhật & Thứ Hai (giờ máy). */
export const isWeeklySummaryDay = (now: Date) => now.getDay() === 0 || now.getDay() === 1;

function windowStats(now: Date, days: DayMap, from: number, to: number) {
  let n = 0;
  let kcal = 0;
  let protein = 0;
  for (let k = from; k <= to; k++) {
    const d = days.get(formatApiDate(addDays(startOfDay(now), -k)));
    if (!d || !dayHasData(d) || !d.totals) continue;
    n++;
    kcal += d.totals.calories;
    protein += d.totals.proteinG;
  }
  return { n, avgKcal: n ? kcal / n : 0, avgProtein: n ? protein / n : 0 };
}

/** 7 ngày vừa xong (không tính hôm nay vì còn dở) so với 7 ngày liền trước. Ít hơn 3 ngày có dữ liệu → null (ẩn thẻ). */
export function weeklySummary(now: Date, days: DayMap, targetKcal: number | null): WeeklySummary | null {
  const cur = windowStats(now, days, 1, 7);
  if (cur.n < 3) return null;
  const prev = windowStats(now, days, 8, 14);
  let pct: number | null = null;
  if (prev.n >= 2 && prev.avgProtein > 0) {
    pct = Math.round(((cur.avgProtein - prev.avgProtein) / prev.avgProtein) * 100);
  }
  return { loggedDays: cur.n, avgKcal: cur.avgKcal, targetKcal, proteinChangePct: pct };
}

// ── Cân nặng 30 ngày ────────────────────────────────────────────────────────

export interface WeightPoint {
  /** Số ngày tính từ đầu cửa sổ 30 ngày (0..29). */
  x: number;
  kg: number;
}

/** Các lần cân trong 30 ngày gần nhất (cũ → mới). `todayKg` (từ /nutrition hôm nay) ghi đè điểm của hôm nay. */
export function weightSeries(now: Date, days: DayMap, todayKg: number | null): WeightPoint[] {
  const today = startOfDay(now);
  const out: WeightPoint[] = [];
  for (let k = 29; k >= 0; k--) {
    const date = addDays(today, -k);
    let kg = days.get(formatApiDate(date))?.weightKg ?? null;
    if (k === 0 && todayKg != null) kg = todayKg;
    if (kg != null) out.push({ x: 29 - k, kg });
  }
  return out;
}

/** Số thập phân kiểu Việt: 72,4. */
export const fmtKg = (v: number) => v.toFixed(1).replace(".", ",");

/** "−0,8 kg" / "+1,2 kg" / "Không đổi". */
export function fmtWeightChange(delta: number): string {
  const r = Math.round(delta * 10) / 10;
  if (r === 0) return "Không đổi";
  return `${r < 0 ? "−" : "+"}${fmtKg(Math.abs(r))} kg`;
}

// ── Chất lượng ăn uống hôm nay ──────────────────────────────────────────────

export type DayGrade = "A" | "B" | "C" | "D" | "F";

/** Cùng ngưỡng với MealScoreCalculator ở backend. */
export const gradeOf = (v: number): DayGrade => (v >= 85 ? "A" : v >= 70 ? "B" : v >= 55 ? "C" : v >= 40 ? "D" : "F");

export const GRADE_LABEL: Record<DayGrade, string> = {
  A: "Rất cân đối",
  B: "Khá cân đối",
  C: "Tạm ổn",
  D: "Cần cải thiện",
  F: "Chưa cân đối",
};

export interface DayQuality {
  value: number;
  grade: DayGrade;
  scoredMeals: number;
  /** Một gợi ý cải thiện (lấy từ bữa điểm thấp nhất); khi không có thì là một điểm tốt. */
  tip: string | null;
  tipIsPositive: boolean;
}

/** Điểm cả ngày = trung bình điểm các bữa đã chấm, có trọng số theo calo (bữa lớn ảnh hưởng nhiều hơn). */
export function dayQuality(meals: MealEntry[] | undefined): DayQuality | null {
  const scored = (meals ?? []).filter((m) => m.isFilled && m.score != null);
  if (!scored.length) return null;
  const weight = scored.reduce((s, m) => s + Math.max(0, m.calories), 0);
  const value = Math.round(
    weight > 0
      ? scored.reduce((s, m) => s + m.score!.value * Math.max(0, m.calories), 0) / weight
      : scored.reduce((s, m) => s + m.score!.value, 0) / scored.length,
  );
  const worst = [...scored].sort((a, b) => a.score!.value - b.score!.value)[0];
  const improvement = worst.score!.improvements.find((t) => t.trim());
  const best = [...scored].sort((a, b) => b.score!.value - a.score!.value)[0];
  const highlight = best.score!.highlights.find((t) => t.trim());
  return {
    value,
    grade: gradeOf(value),
    scoredMeals: scored.length,
    tip: improvement ?? highlight ?? null,
    tipIsPositive: improvement == null && highlight != null,
  };
}
