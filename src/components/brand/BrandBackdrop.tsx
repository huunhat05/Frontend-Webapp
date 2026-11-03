"use client";

// Port của widgets/brand/brand_backdrop.dart: nền trang trí cho layout rộng
// (gradient pastel + vệt sáng + lưới chấm + sao 4 cánh + hạt) và các phần dùng
// lại ở màn auth/welcome (SparkleField).

import { useEffect, useRef } from "react";
import { ParallaxLayer, useParallax } from "@/components/auth/parallax";
import { ParticleField } from "./ParticleField";
import { attachCanvas, hexToRgb } from "./canvasUtil";
import { Colors, Alpha } from "@/lib/colors";

// (x, y theo tỉ lệ, bán kính px)
const STARS: readonly (readonly [number, number, number])[] = [
  [0.08, 0.1, 9],
  [0.86, 0.08, 12],
  [0.93, 0.22, 6],
  [0.14, 0.34, 6],
  [0.8, 0.4, 8],
  [0.05, 0.62, 10],
  [0.45, 0.05, 5],
  [0.62, 0.92, 7],
  [0.28, 0.88, 5],
  [0.95, 0.75, 9],
];

/** Ngôi sao 4 cánh lõm giống logo, tâm tại (r, r). */
function sparklePath(r: number): string {
  const w = r * 0.22;
  const c = r;
  const q = w * 0.4;
  return (
    `M${c} ${c - r}` +
    `Q${c + q} ${c - q} ${c + r} ${c}` +
    `Q${c + q} ${c + q} ${c} ${c + r}` +
    `Q${c - q} ${c + q} ${c - r} ${c}` +
    `Q${c - q} ${c - q} ${c} ${c - r}Z`
  );
}

/** Rải các ngôi sao 4 cánh ở vị trí cố định theo tỉ lệ. */
export function SparkleField({ color, opacity = 1, className, style }: { color: string; opacity?: number; className?: string; style?: React.CSSProperties }) {
  return (
    <div aria-hidden className={`pointer-events-none absolute ${className ?? "inset-0"}`} style={style}>
      {STARS.map(([x, y, r], i) => (
        <svg
          key={i}
          width={r * 2}
          height={r * 2}
          viewBox={`0 0 ${r * 2} ${r * 2}`}
          style={{ position: "absolute", left: `${x * 100}%`, top: `${y * 100}%`, transform: "translate(-50%, -50%)", opacity }}
        >
          <path d={sparklePath(r)} fill={color} />
        </svg>
      ))}
    </div>
  );
}

/** Một vệt sáng tròn mờ dần (radial gradient) — rẻ hơn blur. */
function GlowBlob({ size, rgb, alpha }: { size: string; rgb: string; alpha: number }) {
  return (
    <div
      aria-hidden
      className="pointer-events-none rounded-full"
      style={{
        width: size,
        height: size,
        background: `radial-gradient(closest-side, rgba(${rgb},${alpha}), rgba(${rgb},0))`,
      }}
    />
  );
}

// Lưới chấm nền: khoảng cách, phần vẽ tràn ra mỗi phía, độ sâu parallax.
const GRID_GAP = 28;
const GRID_INSET = 24;
const GRID_DEPTH = -8;

const VIOLET = hexToRgb(Colors.authViolet);
const BLUE = hexToRgb(Colors.authBlue);
const CURSOR_RADIUS = 150;
const CURSOR_PUSH = 10;

/**
 * Lớp phủ chỉ vẽ các chấm trong bán kính quanh con trỏ (~100 chấm), trùng vị
 * trí với lưới nền (kể cả độ dịch parallax): chấm phồng lên, đậm màu, dạt ra xa.
 */
function CursorDots() {
  const controller = useParallax();
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !controller) return;
    const c = controller;
    let w = 0;
    let h = 0;

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      const p = c.pointer;
      const presence = c.presence;
      if (!p || presence < 0.01) return;

      // Quầng sáng mờ dưới con trỏ.
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, CURSOR_RADIUS);
      g.addColorStop(0, `rgba(155,79,211,${0.1 * presence})`);
      g.addColorStop(1, "rgba(155,79,211,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, CURSOR_RADIUS, 0, Math.PI * 2);
      ctx.fill();

      // Gốc lưới trong toạ độ vùng: lùi phần tràn + độ dịch parallax hiện tại.
      const ox = -GRID_INSET + GRID_GAP / 2 + c.x * GRID_DEPTH;
      const oy = -GRID_INSET + GRID_GAP / 2 + c.y * GRID_DEPTH;
      const i0 = Math.floor((p.x - CURSOR_RADIUS - ox) / GRID_GAP);
      const i1 = Math.ceil((p.x + CURSOR_RADIUS - ox) / GRID_GAP);
      const j0 = Math.floor((p.y - CURSOR_RADIUS - oy) / GRID_GAP);
      const j1 = Math.ceil((p.y + CURSOR_RADIUS - oy) / GRID_GAP);

      for (let j = j0; j <= j1; j++) {
        for (let i = i0; i <= i1; i++) {
          const bx = ox + i * GRID_GAP;
          const by = oy + j * GRID_GAP;
          const dx = bx - p.x;
          const dy = by - p.y;
          const d = Math.hypot(dx, dy);
          if (d >= CURSOR_RADIUS) continue;
          const t = 1 - d / CURSOR_RADIUS;
          const e = t * t * (3 - 2 * t); // smoothstep
          const px = d > 0.01 ? bx + (dx / d) * (CURSOR_PUSH * e) : bx;
          const py = d > 0.01 ? by + (dy / d) * (CURSOR_PUSH * e) : by;
          const hue = (dx / CURSOR_RADIUS + 1) / 2;
          const r = Math.round(VIOLET[0] + (BLUE[0] - VIOLET[0]) * hue);
          const gg = Math.round(VIOLET[1] + (BLUE[1] - VIOLET[1]) * hue);
          const b = Math.round(VIOLET[2] + (BLUE[2] - VIOLET[2]) * hue);
          ctx.fillStyle = `rgba(${r},${gg},${b},${0.75 * e * presence})`;
          ctx.beginPath();
          ctx.arc(px, py, 1.1 + 2.4 * e, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    const detach = attachCanvas(canvas, (s) => {
      w = s.w;
      h = s.h;
      draw();
    });
    const unsub = c.subscribe(draw);
    return () => {
      unsub();
      detach();
    };
  }, [controller]);

  if (!controller) return null;
  return <canvas ref={ref} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />;
}

/** Nền trang trí cho layout rộng (đặt trong MouseParallax của AuthFrame). */
export function BrandBackdrop() {
  return (
    <div aria-hidden className="absolute inset-0 overflow-hidden" style={{ background: "linear-gradient(to bottom right, #F6F1FC, #EFE6FA, #E4E8FD)" }}>
      {/* Các lớp dịch theo chuột; lưới chấm và sao vẽ tràn để khi dịch không lộ mép trống. */}
      <ParallaxLayer
        depth={GRID_DEPTH}
        className="pointer-events-none absolute"
        style={{
          inset: -GRID_INSET,
          backgroundImage: `radial-gradient(circle, ${Alpha.violet078} 1.1px, transparent 1.6px)`,
          backgroundSize: `${GRID_GAP}px ${GRID_GAP}px`,
        }}
      />
      <CursorDots />
      <ParallaxLayer depth={36} className="absolute" style={{ left: "-18vmax", top: "-20vmax" }}>
        <GlowBlob size="55vmax" rgb="181,123,230" alpha={0.333} />
      </ParallaxLayer>
      <ParallaxLayer depth={-30} className="absolute" style={{ right: "-12vmax", bottom: "-22vmax" }}>
        <GlowBlob size="60vmax" rgb="169,188,251" alpha={0.333} />
      </ParallaxLayer>
      <ParallaxLayer depth={22} className="absolute" style={{ left: "30%", bottom: "-18vmax" }}>
        <GlowBlob size="38vmax" rgb="240,166,202" alpha={0.2} />
      </ParallaxLayer>
      <ParallaxLayer depth={-18} className="pointer-events-none absolute" style={{ inset: -40 }}>
        <SparkleField color={Colors.brandTop} opacity={0.22} className="inset-0" />
      </ParallaxLayer>
      {/* Hạt lơ lửng trôi chậm, mỗi hạt một độ sâu parallax. */}
      <ParticleField />
    </div>
  );
}
