// Màn Home: nhiệm vụ, thành tích, insight.
import { num, str, strOrNull, bool, arr, parseMacros, type Json, type Macros } from "./common";
import { parseTargets, type NutritionTargets } from "./profile";
import { mealTypeOrNull, type MealType } from "./nutrition";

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
