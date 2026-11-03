// Mức calo của 1 ngày so với mục tiêu + kiểu chữ + format số của chế độ Tháng.

import type { CSSProperties } from "react";
import { Colors } from "@/lib/colors";

export type DayLevel = "under" | "onTarget" | "over" | "logged";

export const LEVELS: Record<DayLevel, { label: string; color: string }> = {
  under: { label: "Thiếu", color: Colors.warning },
  onTarget: { label: "Đạt", color: Colors.success },
  over: { label: "Vượt", color: "#F43F5E" },
  /** Có ghi nhưng hồ sơ chưa có mục tiêu để so. */
  logged: { label: "Đã ghi", color: Colors.violet400 },
};

/** Đạt = trong khoảng 85%–110% mục tiêu calo. */
export function levelOf(calories: number, target: number | null | undefined): DayLevel {
  if (target == null || target <= 0) return "logged";
  const ratio = calories / target;
  if (ratio < 0.85) return "under";
  if (ratio > 1.1) return "over";
  return "onTarget";
}

export const fmt0 = (v: number) => String(Math.round(v));
export const fmt1 = (v: number) => (v === Math.round(v) ? v.toFixed(0) : v.toFixed(1));

export const T = {
  month: { fontSize: 17, fontWeight: 700, color: Colors.inkSoft } as CSSProperties,
  weekday: { fontSize: 11, fontWeight: 600, color: Colors.hint } as CSSProperties,
  cardTitle: { fontSize: 13, fontWeight: 600, color: Colors.inkSubtle } as CSSProperties,
  statValue: { fontSize: 22, fontWeight: 700, color: Colors.inkSoft, lineHeight: 1.1 } as CSSProperties,
  statUnit: { fontSize: 11, fontWeight: 500, color: Colors.hint } as CSSProperties,
  statLabel: { fontSize: 11.5, fontWeight: 500, color: Colors.ink2 } as CSSProperties,
  body: { fontSize: 13, fontWeight: 500, color: Colors.ink2, lineHeight: 1.4 } as CSSProperties,
  bodyStrong: { fontSize: 13, fontWeight: 700, color: Colors.inkSoft } as CSSProperties,
  legend: { fontSize: 11.5, fontWeight: 500, color: Colors.ink2 } as CSSProperties,
};
