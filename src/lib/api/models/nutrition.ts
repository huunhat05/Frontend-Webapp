// Bữa ăn, phân tích ảnh, ngày/tháng dinh dưỡng, gợi ý món.
import { num, numOrNull, str, strOrNull, bool, arr, oneOf, parseMacros, type Json, type Macros } from "./common";
import { parseTargets, type NutritionTargets } from "./profile";

export const MEAL_TYPES = ["BREAKFAST", "LUNCH", "DINNER", "SNACK"] as const;
export type MealType = (typeof MEAL_TYPES)[number];
export const MEAL_NAME: Record<MealType, string> = {
  BREAKFAST: "Bữa sáng",
  LUNCH: "Bữa trưa",
  DINNER: "Bữa tối",
  SNACK: "Bữa phụ",
};
export const mealTypeOrNull = (v: Json) => oneOf(MEAL_TYPES, v);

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
