"use client";

// Tiện ích dùng chung cho tab Stats (StatsScreen, MonthOverview, MealItemFormSheet).

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { animate } from "motion/react";

export const INK = "#1F2937";
export const MUTED = "#6B7280";
export const FAINT = "#9CA3AF";
export const VIOLET = "#7C3AED";
export const TRACK = "#E2D9F0";

/** Chiều rộng vùng nội dung từ đó chuyển layout nhiều cột (kWideContentWidth). */
export const WIDE_CONTENT_WIDTH = 760;

/** Ngày 1 của tháng chứa [d] (monthKey). */
export const monthKey = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1);

/** DateTime.weekday: 1 = Thứ Hai ... 7 = Chủ Nhật. */
export const isoWeekday = (d: Date) => (d.getDay() === 0 ? 7 : d.getDay());

/** Số nguyên → không số lẻ, còn lại 1 chữ số thập phân. */
export const fmtNum = (v: number) => (v === Math.round(v) ? v.toFixed(0) : v.toFixed(1));

/** 1280 → "1.280" (dấu chấm ngăn nghìn kiểu VN). */
export function fmtThousands(v: number): string {
  const r = Math.round(v);
  const digits = Math.abs(r).toString();
  let out = r < 0 ? "-" : "";
  for (let i = 0; i < digits.length; i++) {
    if (i > 0 && (digits.length - i) % 3 === 0) out += ".";
    out += digits[i];
  }
  return out;
}

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

const reduceMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** TweenAnimationBuilder: số chạy mượt tới [target] (easeOutCubic), bắt đầu từ 0. */
export function useTween(target: number, durationMs: number): number {
  const [value, setValue] = useState(0);
  const cur = useRef(0);
  useEffect(() => {
    const controls = animate(cur.current, target, {
      duration: reduceMotion() ? 0 : durationMs / 1000,
      ease: [0.215, 0.61, 0.355, 1],
      onUpdate: (x) => {
        cur.current = x;
        setValue(x);
      },
    });
    return () => controls.stop();
  }, [target, durationMs]);
  return value;
}

/**
 * Vuốt ngang (cả kéo chuột): trả về handler gắn vào vùng chứa. [onSwipe](-1) =
 * vuốt sang phải (về trước), 1 = vuốt sang trái. Đủ nhanh (≥ 250px/s) hoặc đủ xa
 * (≥ 48px) mới tính — chạm nhẹ không bị nhảy. Click ngay sau vuốt bị chặn.
 */
export function useHorizontalSwipe(onSwipe: (dir: -1 | 1) => void) {
  const start = useRef<{ x: number; y: number; t: number } | null>(null);
  const swiped = useRef(false);
  return {
    onPointerDown: (e: React.PointerEvent) => {
      swiped.current = false;
      start.current = { x: e.clientX, y: e.clientY, t: performance.now() };
    },
    onPointerUp: (e: React.PointerEvent) => {
      const s = start.current;
      start.current = null;
      if (!s) return;
      const dx = e.clientX - s.x;
      const dy = e.clientY - s.y;
      if (Math.abs(dx) < 16 || Math.abs(dx) < Math.abs(dy)) return;
      const v = (dx / Math.max(1, performance.now() - s.t)) * 1000;
      const fling = Math.abs(v) >= 250;
      if (!fling && Math.abs(dx) < 48) return;
      swiped.current = true;
      onSwipe((fling ? v : dx) > 0 ? -1 : 1);
    },
    onPointerCancel: () => {
      start.current = null;
    },
    onClickCapture: (e: React.MouseEvent) => {
      if (swiped.current) {
        swiped.current = false;
        e.stopPropagation();
        e.preventDefault();
      }
    },
  };
}

/** FittedBox(BoxFit.scaleDown): co nội dung vừa khung, không phóng to. */
export function FitBox({
  children,
  align = "left",
  fitHeight = false,
  className,
  style,
}: {
  children: React.ReactNode;
  align?: "left" | "center";
  /** true = khung ngoài có chiều cao cố định (do className/style), co cả theo chiều cao. */
  fitHeight?: boolean;
  className?: string;
  style?: React.CSSProperties;
}) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState({ scale: 1, h: undefined as number | undefined });

  const measure = useCallback(() => {
    const o = outer.current;
    const i = inner.current;
    if (!o || !i) return;
    const iw = i.offsetWidth || 1;
    const ih = i.offsetHeight || 1;
    let scale = Math.min(1, o.clientWidth / iw);
    if (fitHeight) scale = Math.min(scale, o.clientHeight / ih);
    setFit((p) => (p.scale === scale && p.h === ih * scale ? p : { scale, h: ih * scale }));
  }, [fitHeight]);

  useLayoutEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    if (outer.current) ro.observe(outer.current);
    if (inner.current) ro.observe(inner.current);
    return () => ro.disconnect();
  }, [measure]);

  const center = align === "center";
  return (
    <div
      ref={outer}
      className={className}
      style={{
        overflow: fitHeight ? "visible" : "hidden",
        display: center ? "flex" : undefined,
        alignItems: center ? "center" : undefined,
        justifyContent: center ? "center" : undefined,
        height: fitHeight ? undefined : fit.h,
        ...style,
      }}
    >
      <div
        ref={inner}
        style={{
          width: "max-content",
          flexShrink: 0,
          transform: fit.scale < 1 ? `scale(${fit.scale})` : undefined,
          transformOrigin: center ? "center" : "left top",
        }}
      >
        {children}
      </div>
    </div>
  );
}

/** Parse số kiểu Dart double.tryParse (sau khi đổi ',' → '.'); null nếu không hợp lệ. */
export function parseDecimal(raw: string): number | null {
  const t = raw.trim().replace(/,/g, ".");
  if (!/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(t)) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}
