"use client";

// Thẻ HERO "Hôm nay" của trang chủ: vòng 2 lớp (ngoài = calo, trong = một macro chọn được) + 3 thanh macro.
// Mỗi con số chỉ xuất hiện một lần: calo ở vòng, gram ở các thanh macro.

import { useEffect, useId, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { NeuCard } from "@/components/neu";
import { formatInt } from "@/lib/format";
import { NeuTones } from "@/lib/neu";
import type { HomeSummary } from "@/lib/api/models";
import { Bar, FOCUS, HS } from "@/components/home/HomeParts";
import { Colors, Alpha } from "@/lib/colors";

type Today = HomeSummary["today"];
type MacroKey = "protein" | "carbs" | "fat";

/** Chữ phụ trên nền lavender — tương phản ≥ 4.5:1 (MUTED #6B7280 chỉ ~4.3). */
/** Đỏ hồng đậm cho trạng thái vượt mục tiêu (luôn đi kèm chữ + icon). */

const RING_STROKE = 14;
const INNER_STROKE = 7;
const RING_GAP = 7;
const RING_MS = 600;

/** Màu & nhãn từng macro (nhãn ngắn dùng cho nút chuyển + chú thích vòng trong). */
const MACROS: Record<MacroKey, { label: string; legend: string; color: string }> = {
  protein: { label: "Đạm", legend: "Đạm (protein)", color: Colors.secondary },
  carbs: { label: "Carb", legend: "Carb", color: Colors.pink600 },
  fat: { label: "Béo", legend: "Chất béo", color: Colors.amber700 },
};
const MACRO_ORDER: MacroKey[] = ["protein", "carbs", "fat"];

/** Một vòng tròn tiến độ (nền + cung có animation). */
function RingArc({
  size,
  stroke,
  inset,
  ratio,
  color,
  track,
}: {
  size: number;
  stroke: number;
  inset: number;
  ratio: number;
  color: string;
  track: string;
}) {
  const [v, setV] = useState(0);
  useEffect(() => {
    const id = requestAnimationFrame(() => setV(ratio));
    return () => cancelAnimationFrame(id);
  }, [ratio]);
  const r = (size - stroke) / 2 - inset;
  const circ = 2 * Math.PI * r;
  return (
    <>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
      {ratio > 0 && (
        <circle
          className="home-t"
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={circ * (1 - v)}
          style={{ transition: `stroke-dashoffset ${RING_MS}ms cubic-bezier(0.215, 0.61, 0.355, 1)` }}
        />
      )}
    </>
  );
}

/** Vòng 2 lớp. Giữa: số calo còn lại + "đã ăn / mục tiêu". Vượt mục tiêu: vòng ngoài đầy màu đỏ hồng + chữ "vượt". */
function CalorieRing({
  eaten,
  target,
  size,
  macro,
  macroEaten,
  macroTarget,
}: {
  eaten: number;
  target: number | null;
  size: number;
  macro: MacroKey;
  macroEaten: number;
  macroTarget: number | null;
}) {
  const gid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const ratio = target == null || target <= 0 ? 0 : Math.min(1, Math.max(0, eaten / target));
  const over = target != null && eaten > target;
  const mRatio = macroTarget == null || macroTarget <= 0 ? 0 : Math.min(1, Math.max(0, macroEaten / macroTarget));
  const mOver = macroTarget != null && macroTarget > 0 && macroEaten > macroTarget;
  const mColor = mOver ? Colors.rose700 : MACROS[macro].color;

  const disc = size - 2 * (RING_STROKE + RING_GAP + INNER_STROKE + 6);
  const discPos = (size - disc) / 2;

  let big: string;
  let caption: string;
  let sub: string | null;
  if (target == null) {
    big = formatInt(eaten);
    caption = "kcal đã ăn";
    sub = null;
  } else if (over) {
    big = `+${formatInt(eaten - target)}`;
    caption = "kcal vượt";
    sub = `${formatInt(eaten)} / ${formatInt(target)}`;
  } else {
    big = formatInt(target - eaten);
    caption = "kcal còn lại";
    sub = `${formatInt(eaten)} / ${formatInt(target)}`;
  }

  const label =
    target == null
      ? `Đã ăn ${formatInt(eaten)} kcal.`
      : over
        ? `Calo: đã ăn ${formatInt(eaten)} trên ${formatInt(target)} kcal, vượt ${formatInt(eaten - target)} kcal.`
        : `Calo: đã ăn ${formatInt(eaten)} trên ${formatInt(target)} kcal, còn ${formatInt(target - eaten)} kcal.`;
  const mLabel =
    macroTarget == null
      ? ` Vòng trong ${MACROS[macro].legend}: ${formatInt(macroEaten)} gam.`
      : ` Vòng trong ${MACROS[macro].legend}: ${formatInt(macroEaten)} trên ${formatInt(macroTarget)} gam.`;

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={label + mLabel}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden style={{ transform: "rotate(-90deg)" }}>
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
            {over ? (
              <>
                <stop offset="0%" stopColor={Colors.rose400} />
                <stop offset="100%" stopColor={Colors.rose700} />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor={Colors.violet400} />
                <stop offset="55%" stopColor={Colors.secondary} />
                <stop offset="100%" stopColor={Colors.pink500} />
              </>
            )}
          </linearGradient>
        </defs>
        <RingArc size={size} stroke={RING_STROKE} inset={0} ratio={ratio} color={`url(#${gid})`} track={Alpha.violet12} />
        <RingArc
          size={size}
          stroke={INNER_STROKE}
          inset={RING_STROKE + RING_GAP}
          ratio={mRatio}
          color={mColor}
          track="rgba(31,41,55,0.08)"
        />
      </svg>
      <div
        aria-hidden
        className="absolute flex flex-col items-center justify-center text-center"
        style={{
          left: discPos,
          top: discPos,
          width: disc,
          height: disc,
          borderRadius: 999,
          background: Colors.white,
          boxShadow: `0 4px 12px ${Alpha.violet14}`,
        }}
      >
        <span className="font-baloo" style={{ fontSize: 32, fontWeight: 700, lineHeight: 1, color: over ? Colors.rose700 : Colors.inkSoft }}>
          {big}
        </span>
        <span className="font-inter" style={{ fontSize: 12, fontWeight: 600, color: over ? Colors.rose700 : Colors.inkSubtle, marginTop: 2 }}>
          {caption}
        </span>
        {sub && (
          <span className="font-inter" style={{ fontSize: 11.5, fontWeight: 500, color: Colors.inkSubtle, marginTop: 1 }}>
            {sub}
          </span>
        )}
      </div>
    </div>
  );
}

/** Nút chuyển macro của vòng trong. Vùng chạm 44px, hình pill 32px. */
function MacroSwitch({ value, onChange }: { value: MacroKey; onChange: (m: MacroKey) => void }) {
  return (
    <div role="group" aria-label="Chọn macro hiển thị ở vòng trong" className="flex" style={{ gap: 4 }}>
      {MACRO_ORDER.map((k) => {
        const on = k === value;
        return (
          <button
            key={k}
            type="button"
            aria-pressed={on}
            onClick={(e) => {
              // Không để chạm lan lên thẻ hero (sẽ mở Thống kê).
              e.stopPropagation();
              onChange(k);
            }}
            className={`flex items-center justify-center ${FOCUS}`}
            style={{ minHeight: 44, minWidth: 64, cursor: "pointer", borderRadius: 999 }}
          >
            <span
              className="font-inter"
              style={{
                display: "flex",
                alignItems: "center",
                height: 32,
                padding: "0 14px",
                borderRadius: 999,
                fontSize: 13,
                fontWeight: 700,
                color: on ? Colors.white : Colors.inkSubtle,
                background: on ? MACROS[k].color : "rgba(255,255,255,0.7)",
                boxShadow: on ? "none" : "inset 0 0 0 1.5px rgba(75,85,99,0.25)",
                transition: "background-color 150ms ease, color 150ms ease",
              }}
            >
              {MACROS[k].label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Một dòng macro: nhãn + "x / y g" + thanh tiến độ. Nơi DUY NHẤT hiện số gram. */
function MacroRow({ k, eaten, target, active }: { k: MacroKey; eaten: number; target: number | null; active: boolean }) {
  const { legend, color } = MACROS[k];
  const over = target != null && target > 0 && eaten > target;
  const ratio = target == null || target <= 0 ? 0 : eaten / target;
  return (
    <div>
      <div className="flex items-baseline">
        <span
          aria-hidden
          style={{
            width: 8,
            height: 8,
            borderRadius: 999,
            background: color,
            alignSelf: "center",
            boxShadow: active ? `0 0 0 3px ${color}33` : "none",
          }}
        />
        <span className="flex-1 font-inter" style={{ ...HS.label, color: Colors.inkSubtle, marginLeft: 6 }}>
          {legend}
        </span>
        <span className="font-baloo" style={{ fontSize: 14, fontWeight: 700, color: over ? Colors.rose700 : Colors.inkSoft }}>
          {formatInt(eaten)}
          <span className="font-inter" style={{ fontSize: 12, fontWeight: 500, color: over ? Colors.rose700 : Colors.inkSubtle }}>
            {target != null ? ` / ${formatInt(target)} g` : " g"}
            {over ? " · vượt" : ""}
          </span>
        </span>
      </div>
      <div style={{ height: 6 }} />
      <Bar ratio={ratio} height={8} color={over ? Colors.rose700 : color} />
    </div>
  );
}

export function HeroCard({ today, onOpen, ringSize = 176 }: { today: Today; onOpen: () => void; ringSize?: number }) {
  const [macro, setMacro] = useState<MacroKey>("protein");
  const eaten = today.totals.calories;
  const t = today.targets;
  const target = t?.calories ?? null;
  const eatenOf: Record<MacroKey, number> = { protein: today.totals.proteinG, carbs: today.totals.carbsG, fat: today.totals.fatG };
  const targetOf: Record<MacroKey, number | null> = { protein: t?.proteinG ?? null, carbs: t?.carbsG ?? null, fat: t?.fatG ?? null };

  return (
    // Cả thẻ bấm được để mở Thống kê (tiện cho chuột/cảm ứng); phần bàn phím/trình đọc màn hình dùng nút "Chi tiết"
    // bên trong. Thẻ không phải button nên không lồng control tương tác; nút chuyển macro dừng lan sự kiện.
    <div onClick={onOpen} className="cursor-pointer rounded-[28px]">
      <NeuCard raised tone={NeuTones.lavenderCard} padding="20px">
        <div className="flex items-center" style={{ minHeight: 28 }}>
          <h2 className="flex-1 font-baloo" style={HS.cardTitle}>
            Hôm nay
          </h2>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpen();
            }}
            aria-label="Chi tiết thống kê hôm nay"
            className={`flex items-center rounded-full ${FOCUS}`}
            style={{ minHeight: 44, margin: "-8px -8px -8px 0", padding: "0 8px 0 12px", cursor: "pointer" }}
          >
            <span className="font-inter" style={HS.link}>
              Chi tiết
            </span>
            <Icon name="chevron_right_rounded" size={18} color={Colors.secondary} />
          </button>
        </div>
        <div style={{ height: 8 }} />
        <div className="flex flex-wrap items-center" style={{ columnGap: 24, rowGap: 16 }}>
          <div className="mx-auto flex flex-col items-center">
            <CalorieRing
              eaten={eaten}
              target={target}
              size={ringSize}
              macro={macro}
              macroEaten={eatenOf[macro]}
              macroTarget={targetOf[macro]}
            />
            {/* Chú thích: nói rõ vòng ngoài / vòng trong đang là gì. */}
            <p className="text-center font-inter" style={{ ...HS.small, color: Colors.inkSubtle, marginTop: 10 }}>
              Vòng ngoài: calo · Vòng trong: <strong style={{ color: Colors.inkSoft }}>{MACROS[macro].label}</strong>
            </p>
            <MacroSwitch value={macro} onChange={setMacro} />
          </div>
          <div className="flex min-w-[200px] flex-1 flex-col" style={{ gap: 12 }}>
            {MACRO_ORDER.map((k) => (
              <MacroRow key={k} k={k} eaten={eatenOf[k]} target={targetOf[k]} active={k === macro} />
            ))}
            {target == null && (
              <p className="font-inter" style={{ ...HS.small, color: Colors.inkSubtle }}>
                Hoàn thiện hồ sơ để có mục tiêu calo
              </p>
            )}
          </div>
        </div>
      </NeuCard>
    </div>
  );
}
