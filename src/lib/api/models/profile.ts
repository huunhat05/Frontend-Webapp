// Hồ sơ sức khoẻ.
import { num, numOrNull, str, strOrNull, bool, oneOf, type Json } from "./common";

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
