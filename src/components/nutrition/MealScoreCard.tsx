"use client";

// Port lib/widgets/nutrition/meal_score_card.dart.
//
// API (giữ sát bản Dart):
//   <MealScoreCard score={MealScore | null} comment?={string | null} loading?={boolean} />
//       score == null → không render gì. loading = đang chấm lại (giữ điểm cũ,
//       hiện spinner nhỏ cạnh tiêu đề).
//   <MealFlagsRow flags={MealFlag[]} />          chip các flag của bữa (rỗng → null)
//   <MealScoreBadge score={MealScore} onTap?={() => void} />   badge "B 78/100" cho timeline
//   showMealScoreSheet({ title, score }): Promise<void>
//       = showMealScoreSheet(context, title:, score:) của Dart; mở bottom sheet
//       chi tiết điểm của 1 bữa đã lưu (tái dùng MealScoreCard), dùng
//       showSheet (không cần context). Dùng ở Stats: onTap của MealScoreBadge.

import { motion } from "motion/react";
import { NeuCard } from "@/components/neu";
import { Spinner } from "@/components/neu/Spinner";
import { Icon, type IconName } from "@/components/icons/Icon";
import { showSheet } from "@/components/overlay/overlay";
import { NeuTones, withAlpha } from "@/lib/neu";
import { MEAL_FLAGS, type MealFlag, type MealGrade, type MealScore, type MealScoreBreakdownItem } from "@/lib/api/models";
import { Colors } from "@/lib/colors";


function gradeColor(grade: MealGrade): string {
  switch (grade) {
    case "A":
      return Colors.green600;
    case "B":
      return "#0D9488";
    case "C":
      return Colors.yellow600;
    case "D":
      return "#EA580C";
    case "F":
      return Colors.red600;
  }
}

export function MealScoreCard({
  score,
  comment,
  loading = false,
}: {
  score: MealScore | null;
  comment?: string | null;
  loading?: boolean;
}) {
  if (!score) return null;
  const color = gradeColor(score.grade);
  const note = comment?.trim();

  return (
    <NeuCard tone={NeuTones.lavenderCard} padding={18}>
      <div className="flex items-start" style={{ gap: 14 }}>
        <GradeBadge grade={score.grade} value={score.value} color={color} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center">
            <span className="font-inter text-[13px] font-bold" style={{ color: Colors.inkSoft }}>
              Điểm bữa ăn
            </span>
            {loading && (
              <span className="ml-2 flex" role="status" aria-label="Đang chấm lại">
                <Spinner size={11} stroke={1.8} color={Colors.violet400} />
              </span>
            )}
          </div>
          {note && (
            <div className="mt-1.5">
              <SpeechBubble text={note} />
            </div>
          )}
        </div>
      </div>
      <div style={{ height: 16 }} />
      {score.breakdown.map((b) => (
        <div key={b.key} style={{ paddingBottom: 8 }}>
          <BreakdownBar item={b} color={color} showAiIcon={b.key === "QUALITY" && score.qualitySource === "AI"} />
        </div>
      ))}
      {score.highlights.length > 0 && (
        <div style={{ marginTop: 6 }}>
          {score.highlights.map((h, i) => (
            <NoteLine key={`h${i}`} icon="✓" text={h} color={Colors.green600} />
          ))}
        </div>
      )}
      {score.improvements.length > 0 && (
        <div style={{ marginTop: score.highlights.length === 0 ? 6 : 2 }}>
          {score.improvements.map((h, i) => (
            <NoteLine key={`i${i}`} icon="↑" text={h} color={Colors.yellow600} />
          ))}
        </div>
      )}
    </NeuCard>
  );
}

function GradeBadge({ grade, value, color }: { grade: MealGrade; value: number; color: string }) {
  return (
    <motion.div
      className="flex shrink-0 flex-col items-center justify-center rounded-full"
      style={{
        width: 64,
        height: 64,
        background: withAlpha(color, 0.14),
        border: `2.5px solid ${color}`,
        boxSizing: "border-box",
      }}
      // Curves.elasticOut 480ms (xấp xỉ bằng keyframe nảy).
      initial={{ scale: 0 }}
      animate={{ scale: [0, 1.22, 0.93, 1.04, 1] }}
      transition={{ duration: 0.48, times: [0, 0.22, 0.48, 0.74, 1], ease: "easeOut" }}
    >
      <span className="font-baloo text-[22px] font-extrabold" style={{ color, lineHeight: 1 }}>
        {grade}
      </span>
      <span className="font-inter text-[9px] font-semibold" style={{ color }}>
        {value}/100
      </span>
    </motion.div>
  );
}

function SpeechBubble({ text }: { text: string }) {
  return (
    <div className="bg-white" style={{ padding: "7px 10px", borderRadius: 12 }}>
      <p className="font-inter text-[12px] italic" style={{ color: Colors.inkSoft }}>
        {text}
      </p>
    </div>
  );
}

function BreakdownBar({ item, color, showAiIcon }: { item: MealScoreBreakdownItem; color: string; showAiIcon: boolean }) {
  const ratio = item.max > 0 ? Math.min(1, Math.max(0, item.points / item.max)) : 0;
  return (
    <div>
      <div className="flex items-center justify-between">
        <div className="flex min-w-0 flex-1 items-center">
          <span className="min-w-0 font-inter text-[12px] font-semibold" style={{ color: Colors.inkSoft }}>
            {item.label}
          </span>
          {showAiIcon && (
            <span className="ml-1 flex">
              <Icon name="auto_awesome" size={12} color={color} />
            </span>
          )}
        </div>
        <span className="font-inter text-[11px]" style={{ color: Colors.ink2 }}>
          {item.points}/{item.max}
        </span>
      </div>
      <div className="mt-1 overflow-hidden" style={{ height: 7, borderRadius: 6, background: "#E5E1F0" }}>
        <motion.div
          style={{ height: "100%", background: color }}
          initial={{ width: 0 }}
          animate={{ width: `${ratio * 100}%` }}
          transition={{ duration: 0.5, ease: [0.215, 0.61, 0.355, 1] }}
        />
      </div>
    </div>
  );
}

function NoteLine({ icon, text, color }: { icon: string; text: string; color: string }) {
  return (
    <div className="flex items-start" style={{ paddingTop: 4, gap: 6 }}>
      <span className="text-[12px] font-extrabold" style={{ color }}>
        {icon}
      </span>
      <span className="min-w-0 flex-1 font-inter text-[12px]" style={{ color: Colors.inkSoft }}>
        {text}
      </span>
    </div>
  );
}

const FLAG_ICON: Record<MealFlag, IconName> = {
  VEGETABLES: "eco_rounded",
  LEAN_PROTEIN: "fitness_center_rounded",
  WHOLE_GRAIN: "grain_rounded",
  FRUIT: "apple_rounded",
  FRIED: "local_fire_department_rounded",
  HIGH_SUGAR: "icecream_rounded",
  SUGARY_DRINK: "local_cafe_rounded",
  PROCESSED_MEAT: "lunch_dining_rounded",
  HIGH_SODIUM: "water_drop_rounded",
};

/** Hàng chip nhỏ hiển thị các flag của bữa ăn — rỗng thì không render. */
export function MealFlagsRow({ flags }: { flags: MealFlag[] }) {
  if (flags.length === 0) return null;
  return (
    <div className="flex flex-wrap" style={{ gap: 6 }}>
      {flags.map((f) => {
        const info = MEAL_FLAGS[f];
        const color = info.positive ? Colors.green600 : Colors.amber700;
        return (
          <span
            key={f}
            className="inline-flex items-center"
            style={{ padding: "5px 9px", borderRadius: 10, background: withAlpha(color, 0.12), gap: 4 }}
          >
            <Icon name={FLAG_ICON[f]} size={13} color={color} />
            <span className="font-inter text-[11px] font-semibold" style={{ color }}>
              {info.label}
            </span>
          </span>
        );
      })}
    </div>
  );
}

/** Badge điểm gọn cho timeline (vd "B 78/100") — chạm mở showMealScoreSheet. */
export function MealScoreBadge({ score, onTap }: { score: MealScore; onTap?: () => void }) {
  const color = gradeColor(score.grade);
  const body = (
    <>
      <span className="font-baloo text-[14px] font-extrabold" style={{ color, lineHeight: 1.1 }}>
        {score.grade}
      </span>
      <span className="ml-1 font-inter text-[11px] font-semibold" style={{ color }}>
        {score.value}/100
      </span>
      {onTap && <Icon name="chevron_right_rounded" size={14} color={color} />}
    </>
  );
  const style: React.CSSProperties = { padding: "3px 8px", borderRadius: 999, background: withAlpha(color, 0.12) };
  const label = `Điểm bữa ăn ${score.value}, hạng ${score.grade}`;
  if (!onTap) {
    return (
      <span className="inline-flex items-center" style={style} aria-label={label} role="img">
        {body}
      </span>
    );
  }
  return (
    <button type="button" onClick={onTap} aria-label={label} className="neu-btn inline-flex cursor-pointer items-center" style={style}>
      {body}
    </button>
  );
}

/** Bottom sheet chi tiết điểm của 1 bữa đã lưu (tái dùng MealScoreCard). */
export function showMealScoreSheet({ title, score }: { title: string; score: MealScore }): Promise<void> {
  return showSheet<void>(
    () => (
      <div
        className="overflow-y-auto overscroll-contain"
        style={{
          background: NeuTones.mainWhite.base,
          borderRadius: "24px 24px 0 0",
          maxHeight: "85dvh",
          padding: "12px 16px calc(20px + env(safe-area-inset-bottom))",
        }}
      >
        <div className="flex justify-center">
          <span className="block rounded-sm" style={{ width: 40, height: 4, background: Colors.gray300 }} />
        </div>
        <h2 className="font-baloo text-[19px] font-bold" style={{ color: Colors.inkSoft, marginTop: 14 }}>
          {title}
        </h2>
        <p className="font-inter text-[12px]" style={{ color: Colors.ink2, marginTop: 4 }}>
          Chấm theo mục tiêu dinh dưỡng hiện tại của bạn
        </p>
        <div style={{ marginTop: 14 }}>
          <MealScoreCard score={score} />
        </div>
      </div>
    ),
    { bare: true },
  );
}
