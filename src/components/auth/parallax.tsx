"use client";

// Port của widgets/layout/mouse_parallax.dart: theo dõi chuột trong một vùng
// (làm mượt bằng rAF, tự dừng khi đứng yên) và cho các ParallaxLayer dịch theo.
// Không dùng React state cho từng khung hình — các lớp ghi thẳng transform.

import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { motion } from "motion/react";

type Listener = () => void;

export class ParallaxController {
  /** Vị trí chuột chuẩn hoá về [-1, 1] quanh tâm vùng. */
  x = 0;
  y = 0;
  /** Vị trí con trỏ (px, toạ độ vùng); null khi chưa từng rê. */
  pointer: { x: number; y: number } | null = null;
  /** 0 → 1: chuột đang ở trong vùng hay không. */
  presence = 0;
  private listeners = new Set<Listener>();

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  notify() {
    this.listeners.forEach((fn) => fn());
  }
}

const ParallaxContext = createContext<ParallaxController | null>(null);

export const useParallax = () => useContext(ParallaxContext);

/** true khi người dùng bật "giảm chuyển động" (MediaQuery.disableAnimations). */
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
}

const EASE_OFFSET = 0.08;
const EASE_POINTER = 0.22;
const EASE_PRESENCE = 0.12;

export function MouseParallax({ children, className, style }: { children: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  const reduce = usePrefersReducedMotion();
  const [controller] = useState(() => new ParallaxController());
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || reduce) return;
    const c = controller;
    let tx = 0;
    let ty = 0;
    let tp: { x: number; y: number } | null = null;
    let tPresence = 0;
    let raf = 0;
    let running = false;

    const tick = () => {
      c.x += (tx - c.x) * EASE_OFFSET;
      c.y += (ty - c.y) * EASE_OFFSET;
      if (tp) {
        c.pointer = c.pointer ? { x: c.pointer.x + (tp.x - c.pointer.x) * EASE_POINTER, y: c.pointer.y + (tp.y - c.pointer.y) * EASE_POINTER } : { ...tp };
      }
      c.presence += (tPresence - c.presence) * EASE_PRESENCE;

      const settled =
        Math.hypot(c.x - tx, c.y - ty) < 0.001 &&
        (!tp || !c.pointer || Math.hypot(c.pointer.x - tp.x, c.pointer.y - tp.y) < 0.3) &&
        Math.abs(c.presence - tPresence) < 0.005;
      if (settled) {
        c.x = tx;
        c.y = ty;
        c.pointer = tp;
        c.presence = tPresence;
        running = false;
      }
      c.notify();
      raf = running ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => {
      if (running || document.hidden) return;
      running = true;
      raf = requestAnimationFrame(tick);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return; // cảm ứng không có hover
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;
      const lx = e.clientX - r.left;
      const ly = e.clientY - r.top;
      tx = Math.max(-1, Math.min(1, (lx / r.width) * 2 - 1));
      ty = Math.max(-1, Math.min(1, (ly / r.height) * 2 - 1));
      tp = { x: lx, y: ly };
      tPresence = 1;
      wake();
    };
    const onLeave = () => {
      tx = 0;
      ty = 0;
      tPresence = 0;
      wake();
    };
    const onVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(raf);
        running = false;
      } else if (tx !== c.x || ty !== c.y || tPresence !== c.presence) wake();
    };

    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVisibility);
      cancelAnimationFrame(raf);
    };
  }, [controller, reduce]);

  return (
    <ParallaxContext.Provider value={reduce ? null : controller}>
      <div ref={ref} className={className} style={style}>
        {children}
      </div>
    </ParallaxContext.Provider>
  );
}

/**
 * Một lớp di chuyển theo chuột. [depth] là số px dịch tối đa khi chuột ở mép
 * vùng; số âm thì đi ngược chiều chuột (lớp ở xa).
 */
export function ParallaxLayer({
  depth,
  children,
  className,
  style,
}: {
  depth: number;
  children?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  const controller = useParallax();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!controller || depth === 0 || !el) return;
    const apply = () => {
      el.style.transform = `translate3d(${controller.x * depth}px, ${controller.y * depth}px, 0)`;
    };
    apply();
    return controller.subscribe(apply);
  }, [controller, depth]);
  return (
    <div ref={ref} className={className} style={{ willChange: controller && depth !== 0 ? "transform" : undefined, ...style }}>
      {children}
    </div>
  );
}

/** Cho [children] nhấp nhô nhẹ lên xuống liên tục như đang bay lơ lửng (IdleFloat). */
export function IdleFloat({
  children,
  amplitude = 6,
  periodMs = 4200,
  phase = 0,
  className,
  style,
}: {
  children: React.ReactNode;
  amplitude?: number;
  periodMs?: number;
  /** 0 → 1: lệch nhịp để các phần tử không nhấp nhô cùng lúc. */
  phase?: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  const period = periodMs / 1000;
  return (
    <motion.div
      className={className}
      style={style}
      animate={{ y: [0, amplitude, 0, -amplitude, 0] }}
      transition={{ duration: period, repeat: Infinity, ease: "easeInOut", times: [0, 0.25, 0.5, 0.75, 1], delay: -phase * period }}
    >
      {children}
    </motion.div>
  );
}
