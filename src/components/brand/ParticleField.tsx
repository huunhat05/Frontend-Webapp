"use client";

// Port của widgets/brand/particle_field.dart: các hạt tròn lơ lửng trôi chậm,
// mỗi hạt một độ sâu parallax và né nhẹ khi con trỏ đi qua. Vị trí tính trực
// tiếp từ thời gian; rAF tạm dừng khi tab ẩn, đứng yên khi giảm chuyển động.

import { useEffect, useRef } from "react";
import { useParallax, usePrefersReducedMotion } from "@/components/auth/parallax";
import { attachCanvas, hexToRgb, seededRandom, type CanvasSize } from "./canvasUtil";
import { Colors } from "@/lib/colors";

interface Particle {
  bx: number;
  by: number;
  vx: number; // px/giây
  vy: number;
  radius: number;
  depth: number; // px dịch tối đa theo chuột
  alpha: number;
  phase: number;
  rgb: [number, number, number];
}

const PALETTE = [Colors.brandTop, Colors.authPeriwinkle, "#B98AF0", "#F0A6CA"].map(hexToRgb);

function generate({ w, h }: CanvasSize): Particle[] {
  if (w <= 0 || h <= 0) return [];
  const rnd = seededRandom(7);
  const count = Math.round(Math.min(64, Math.max(28, (w * h) / 19000)));
  return Array.from({ length: count }, () => {
    const r = 1.4 + Math.pow(rnd(), 2.2) * 4.6;
    const angle = rnd() * Math.PI * 2;
    const speed = 5 + rnd() * 12;
    return {
      bx: rnd() * w,
      by: rnd() * h,
      vx: Math.cos(angle) * speed,
      vy: (Math.sin(angle) * 0.6 - 0.4) * speed,
      radius: r,
      depth: 8 + r * 9,
      alpha: 0.28 + rnd() * 0.32,
      phase: rnd() * Math.PI * 2,
      rgb: PALETTE[Math.floor(rnd() * PALETTE.length)],
    };
  });
}

const MARGIN = 40;
const REPEL_RADIUS = 130;
const REPEL_PUSH = 22;
const mod = (a: number, n: number) => ((a % n) + n) % n;

export function ParticleField() {
  const ref = useRef<HTMLCanvasElement>(null);
  const controller = useParallax();
  const reduce = usePrefersReducedMotion();

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let particles: Particle[] = [];
    let size: CanvasSize = { w: 0, h: 0 };
    let raf = 0;
    const t0 = performance.now();

    const draw = (now: number) => {
      const t = reduce ? 0 : (now - t0) / 1000;
      ctx.clearRect(0, 0, size.w, size.h);
      const ox = controller?.x ?? 0;
      const oy = controller?.y ?? 0;
      const pointer = controller?.pointer ?? null;
      const presence = controller?.presence ?? 0;
      const W = size.w + MARGIN * 2;
      const H = size.h + MARGIN * 2;

      for (const p of particles) {
        // Trôi + lắc nhẹ, quấn vòng qua mép (có lề để không "bật" ra đột ngột).
        const sx = Math.sin(t * 0.6 + p.phase) * 6;
        const sy = Math.cos(t * 0.45 + p.phase) * 4;
        let x = mod(p.bx + p.vx * t + MARGIN, W) - MARGIN + sx + ox * p.depth;
        let y = mod(p.by + p.vy * t + MARGIN, H) - MARGIN + sy + oy * p.depth;

        if (pointer && presence > 0.01) {
          const dx = x - pointer.x;
          const dy = y - pointer.y;
          const dist = Math.hypot(dx, dy);
          if (dist < REPEL_RADIUS && dist > 0.01) {
            const k = 1 - dist / REPEL_RADIUS;
            const push = REPEL_PUSH * k * k * presence;
            x += (dx / dist) * push;
            y += (dy / dist) * push;
          }
        }

        const twinkle = 0.75 + 0.25 * Math.sin(t * 1.3 + p.phase * 3);
        const a = p.alpha * twinkle;
        const [r, g, b] = p.rgb;
        if (p.radius > 3) {
          // Quầng mờ cho hạt to thay cho blur (rẻ hơn).
          ctx.fillStyle = `rgba(${r},${g},${b},${a * 0.25})`;
          ctx.beginPath();
          ctx.arc(x, y, p.radius * 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = `rgba(${r},${g},${b},${a})`;
        ctx.beginPath();
        ctx.arc(x, y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const loop = (now: number) => {
      draw(now);
      raf = requestAnimationFrame(loop);
    };
    const start = () => {
      if (reduce || raf) return;
      raf = requestAnimationFrame(loop);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const onVisibility = () => (document.hidden ? stop() : start());

    const detach = attachCanvas(canvas, (s) => {
      size = s;
      particles = generate(s);
      draw(performance.now()); // đổi cỡ làm canvas bị xoá → vẽ lại ngay
    });
    start();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stop();
      detach();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [controller, reduce]);

  return <canvas ref={ref} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />;
}
