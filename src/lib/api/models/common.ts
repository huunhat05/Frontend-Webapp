// Helper chuẩn hoá JSON dùng chung + kiểu Macros.
/* eslint-disable @typescript-eslint/no-explicit-any */
export type Json = any;

export const num = (v: Json, d = 0): number => (typeof v === "number" ? v : d);
export const numOrNull = (v: Json): number | null => (typeof v === "number" ? v : null);
export const str = (v: Json, d = ""): string => (typeof v === "string" ? v : d);
export const strOrNull = (v: Json): string | null => (typeof v === "string" ? v : null);
export const bool = (v: Json, d = false): boolean => (typeof v === "boolean" ? v : d);
export const arr = (v: Json): Json[] => (Array.isArray(v) ? v : []);
export const oneOf = <T extends string>(values: readonly T[], v: Json): T | null =>
  values.includes(v) ? (v as T) : null;

export interface Macros {
  calories: number;
  proteinG: number;
  fatG: number;
  carbsG: number;
}

export const parseMacros = (j: Json): Macros => ({
  calories: num(j?.calories),
  proteinG: num(j?.proteinG),
  fatG: num(j?.fatG),
  carbsG: num(j?.carbsG),
});

export const EMPTY_MACROS: Macros = { calories: 0, proteinG: 0, fatG: 0, carbsG: 0 };
