"use client";

// Card tóm tắt dinh dưỡng ngày: vòng calo, thanh macro, cân nặng.

import { Icon } from "@/components/icons/Icon";
import { NeuCard, NeuTextField } from "@/components/neu";
import { Spinner } from "@/components/neu/Spinner";
import { useElementWidth } from "@/components/pro/useElementWidth";
import type { Macros, NutritionTargets } from "@/lib/api/models";
import { NeuTones } from "@/lib/neu";
import { Colors } from "@/lib/colors";
import { clamp, FitBox, fmtThousands, useTween } from "./statsUtil";

const RING_SIZE = 124;

export function DailySummaryCard({
  summary,
  targets,
  weightText,
  onWeightChange,
  savingWeight,
  onWeightSubmitted,
}: {
  summary: Macros;
  targets: NutritionTargets | null;
  weightText: string;
  onWeightChange: (v: string) => void;
  savingWeight: boolean;
  onWeightSubmitted: (v: string) => void;
}) {
  const target = targets?.calories ?? null;
  const [boxRef, boxWidth] = useElementWidth<HTMLDivElement>();
  const ring = <CalorieRing eaten={summary.calories} target={target} />;
  const macros = (
    <div className="flex flex-col" style={{ gap: 12 }}>
      <MacroBar label="Đạm" value={summary.proteinG} target={targets?.proteinG} color={Colors.violet500} />
      <MacroBar label="Tinh bột" value={summary.carbsG} target={targets?.carbsG} color={Colors.green500} />
      <MacroBar label="Chất béo" value={summary.fatG} target={targets?.fatG} color={Colors.warning} />
    </div>
  );
  // Cột thanh macro cạnh vòng tròn cần ~135px để "Tinh bột" + "160/348g" không bị
  // cắt. Màn hẹp → xếp dọc: vòng ở trên, thanh rộng hết thẻ.
  const stacked = boxWidth > 0 && boxWidth - RING_SIZE - 18 < 135;

  return (
    <NeuCard raised tone={NeuTones.lavenderCard} padding={18}>
      {/* Flutter: Wrap(spaceBetween) trong Column căn trái co theo nội dung → 2 chữ đứng sát nhau. */}
      <div className="flex flex-wrap items-center" style={{ columnGap: 12, rowGap: 2 }}>
        <span className="font-inter" style={{ fontSize: 13, fontWeight: 600, color: Colors.inkSubtle }}>
          Dinh dưỡng trong ngày
        </span>
        {target != null && (
          <span className="font-inter" style={{ fontSize: 12, fontWeight: 500, color: Colors.ink2 }}>
            Đã ăn {fmtThousands(summary.calories)} / {fmtThousands(target)} kcal
          </span>
        )}
      </div>
      <div style={{ height: 16 }} />
      <div ref={boxRef}>
        {stacked ? (
          <div className="flex flex-col items-center">
            {ring}
            <div style={{ height: 18 }} />
            <div className="w-full">{macros}</div>
          </div>
        ) : (
          <div className="flex items-center" style={{ gap: 18 }}>
            {ring}
            <div className="min-w-0 flex-1">{macros}</div>
          </div>
        )}
      </div>
      <div style={{ height: 16 }} />
      <div style={{ height: 1, background: Colors.lavenderTrack }} />
      <div style={{ height: 12 }} />
      <WeightRow value={weightText} onChange={onWeightChange} saving={savingWeight} onSubmitted={onWeightSubmitted} />
    </NeuCard>
  );
}

/**
 * Vòng tròn calo: cung tô dần theo đã ăn / mục tiêu, giữa vòng là số CÒN LẠI.
 * Màu theo trạng thái — cùng ngưỡng với lịch tháng: <85% đang thiếu, 85–110% đạt,
 * >110% vượt.
 */
function CalorieRing({ eaten, target }: { eaten: number; target: number | null }) {
  const hasTarget = target != null && target > 0;
  const ratio = hasTarget ? eaten / target : 0;
  const over = ratio > 1.1;
  const onTarget = ratio >= 0.85 && !over;
  const colors = over ? [Colors.rose400, "#E11D48"] : onTarget ? [Colors.emerald400, Colors.green600] : [Colors.violet400, Colors.secondary];

  let caption: string;
  let number: number;
  if (!hasTarget) {
    caption = "Đã ăn";
    number = eaten;
  } else if (eaten > target) {
    caption = "Vượt";
    number = eaten - target;
  } else {
    caption = "Còn lại";
    number = target - eaten;
  }

  const progress = useTween(clamp(ratio, 0, 1), 600);
  const stroke = 12;
  const c = RING_SIZE / 2;
  const r = RING_SIZE / 2 - stroke / 2;
  const gid = `ring-grad-${colors[0].slice(1)}`;
  const theta = 2 * Math.PI * progress;
  let arc: string | null = null;
  if (progress > 0) {
    const pt = (a: number) => `${c + r * Math.sin(a)} ${c - r * Math.cos(a)}`;
    arc =
      progress >= 0.9999
        ? `M ${pt(0)} A ${r} ${r} 0 1 1 ${pt(Math.PI)} A ${r} ${r} 0 1 1 ${pt(2 * Math.PI)}`
        : `M ${pt(0)} A ${r} ${r} 0 ${theta > Math.PI ? 1 : 0} 1 ${pt(theta)}`;
  }

  return (
    <div
      role="img"
      aria-label={
        hasTarget
          ? `Đã ăn ${Math.round(eaten)} trên ${Math.round(target)} kilocalo, ${caption.toLowerCase()} ${Math.round(number)}`
          : `Đã ăn ${Math.round(eaten)} kilocalo`
      }
      className="relative shrink-0"
      style={{ width: RING_SIZE, height: RING_SIZE }}
    >
      <svg width={RING_SIZE} height={RING_SIZE} viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`} aria-hidden>
        <defs>
          <linearGradient id={gid} gradientUnits="userSpaceOnUse" x1="0" y1={stroke / 2} x2="0" y2={RING_SIZE - stroke / 2}>
            <stop offset="0" stopColor={colors[0]} />
            <stop offset="1" stopColor={colors[1]} />
          </linearGradient>
        </defs>
        <circle cx={c} cy={c} r={r} fill="none" stroke={Colors.lavenderTrack} strokeWidth={stroke} />
        {arc && <path d={arc} fill="none" stroke={`url(#${gid})`} strokeWidth={stroke} strokeLinecap="round" />}
      </svg>
      {/* Chữ nằm gọn trong lòng vòng (padding 22). */}
      <div className="absolute" style={{ inset: 22 }}>
        <FitBox align="center" fitHeight className="h-full w-full">
          <div className="flex flex-col items-center" aria-hidden>
            <span className="font-inter" style={{ fontSize: 11, fontWeight: 600, color: Colors.ink2, lineHeight: 1.3 }}>
              {caption}
            </span>
            <span
              className="font-inter"
              style={{ fontSize: 26, lineHeight: 1.15, fontWeight: 800, color: over ? Colors.rose700 : Colors.inkSoft }}
            >
              {fmtThousands(number)}
            </span>
            <span className="font-inter" style={{ fontSize: 11, color: Colors.ink2, lineHeight: 1.3 }}>
              kcal
            </span>
          </div>
        </FitBox>
      </div>
    </div>
  );
}

/** Một chất đa lượng: nhãn + "đã ăn/mục tiêu" trên một hàng, thanh tiến độ bên dưới. */
function MacroBar({ label, value, target, color }: { label: string; value: number; target?: number | null; color: string }) {
  const hasTarget = target != null && target > 0;
  return (
    <div>
      <div className="flex items-center">
        <span className="min-w-0 flex-1 truncate font-inter" style={{ fontSize: 12, fontWeight: 500, color: Colors.inkSubtle }}>
          {label}
        </span>
        <span style={{ width: 6 }} />
        <span className="font-inter" style={{ fontSize: 12, fontWeight: 700, color: Colors.inkSoft }}>
          {hasTarget ? `${value.toFixed(0)}/${target.toFixed(0)}g` : `${value.toFixed(0)}g`}
        </span>
      </div>
      <div style={{ height: 5 }} />
      <div
        className="overflow-hidden"
        style={{ height: 7, borderRadius: 4, background: Colors.lavenderTrack }}
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={hasTarget ? Math.round(clamp(value / target, 0, 1) * 100) : 0}
      >
        <div style={{ height: "100%", width: `${hasTarget ? clamp(value / target, 0, 1) * 100 : 0}%`, background: color }} />
      </div>
    </div>
  );
}

/** Cân nặng của ngày đang xem: một hàng mảnh cuối thẻ. */
function WeightRow({
  value,
  onChange,
  saving,
  onSubmitted,
}: {
  value: string;
  onChange: (v: string) => void;
  saving: boolean;
  onSubmitted: (v: string) => void;
}) {
  return (
    <div className="flex items-center">
      <Icon name="monitor_weight_outlined" size={18} color={Colors.ink2} />
      <span style={{ width: 8 }} />
      <span className="flex-1 font-inter" style={{ fontSize: 13, fontWeight: 500, color: Colors.inkSubtle }}>
        Cân nặng
      </span>
      <style>{`.weight-field .neu-input::placeholder{color:${Colors.placeholder};font-size:12px}`}</style>
      <div className="weight-field" style={{ width: 96 }}>
        <NeuTextField
          hint="Nhập"
          label="Cân nặng (kg)"
          main
          height={36}
          horizontalPadding={8}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.nativeEvent.isComposing) {
              e.preventDefault();
              onSubmitted(e.currentTarget.value);
            }
          }}
          inputMode="decimal"
          enterKeyHint="done"
          autoComplete="off"
          style={{ textAlign: "center", fontSize: 14, fontWeight: 700, color: Colors.inkSoft }}
          suffixIcon={saving ? <Spinner size={12} stroke={1.6} color={Colors.violet400} /> : undefined}
        />
      </div>
      <span style={{ width: 8 }} />
      <span className="font-inter" style={{ fontSize: 13, color: Colors.ink2 }}>
        kg
      </span>
    </div>
  );
}
