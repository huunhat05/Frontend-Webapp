"use client";

// Các khối con của StatsScreen (port các widget private _Xxx trong stats_screen.dart).

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Icon } from "@/components/icons/Icon";
import { NeuButton, NeuCard, NeuChip, NeuSegmented, NeuSurface, NeuTextField } from "@/components/neu";
import { Spinner } from "@/components/neu/Spinner";
import { showDialog } from "@/components/overlay/overlay";
import { useElementWidth } from "@/components/pro/useElementWidth";
import { MealScoreBadge, showMealScoreSheet } from "@/components/nutrition/MealScoreCard";
import type { MealEntry, MealItem, MealType, Macros, NutritionTargets } from "@/lib/api/models";
import { NeuDepth, NeuRadius, NeuTones } from "@/lib/neu";
import { addDays } from "@/lib/format";
import { clamp, FitBox, fmtNum, fmtThousands, isoWeekday, useHorizontalSwipe, useTween } from "./statsUtil";
import { Colors, Alpha } from "@/lib/colors";

const VIOLET_ON = NeuTones.violet.onColor;

const HEADER_WEEKDAY: Record<number, string> = {
  1: "Thứ 2",
  2: "Thứ 3",
  3: "Thứ 4",
  4: "Thứ 5",
  5: "Thứ 6",
  6: "Thứ 7",
  7: "Chủ Nhật",
};

const CHIP_WEEKDAY: Record<number, string> = { 1: "TH 2", 2: "TH 3", 3: "TH 4", 4: "TH 5", 5: "TH 6", 6: "TH 7", 7: "CN" };

const MEAL_GRADIENT: Record<MealType, string> = {
  BREAKFAST: `linear-gradient(135deg, ${Colors.cyan300}, ${Colors.sky400})`,
  LUNCH: `linear-gradient(135deg, ${Colors.amber200}, ${Colors.amber400})`,
  DINNER: "linear-gradient(135deg, #FDA4AF, #F472B6)",
  SNACK: `linear-gradient(135deg, ${Colors.emerald300}, ${Colors.emerald400})`,
};

const SECTION_TITLE: React.CSSProperties = { fontSize: 17, fontWeight: 700, color: Colors.inkSoft, lineHeight: 1.2 };
const BUTTON_TEXT: React.CSSProperties = { fontSize: 16, fontWeight: 700 };

export { SECTION_TITLE };

const pad2 = (n: number) => String(n).padStart(2, "0");

// ─── Trạng thái lỗi (có nút thử lại) ─────────────────────────────────────────

export function ErrorView({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="flex min-h-[60dvh] items-center justify-center" style={{ padding: 24 }}>
      <div className="flex flex-col items-center">
        <Icon name="cloud_off_rounded" size={40} color={Colors.hint} />
        <div style={{ height: 12 }} />
        <p className="text-center font-inter" style={{ fontSize: 14, color: Colors.ink2 }}>
          {message}
        </p>
        <div style={{ height: 16 }} />
        <NeuButton tone="violetPink" width={160} height={46} onClick={onRetry}>
          <span className="font-baloo" style={BUTTON_TEXT}>
            Thử lại
          </span>
        </NeuButton>
      </div>
    </div>
  );
}

// ─── 1. Header ────────────────────────────────────────────────────────────────

export type ViewMode = "day" | "month";

export function HeaderRow({
  date,
  title,
  viewMode,
  onViewModeChanged,
  large,
}: {
  date: Date;
  /** Thay cho nhãn ngày (dùng ở chế độ Tháng). */
  title?: string;
  viewMode: ViewMode;
  onViewModeChanged: (m: ViewMode) => void;
  /** PC: tiêu đề cỡ 28. */
  large: boolean;
}) {
  const weekdayLabel = HEADER_WEEKDAY[isoWeekday(date)] ?? "";
  const dateLabel = `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}`;
  return (
    <div className="flex items-center justify-between" style={{ gap: 8 }}>
      <h1
        className="min-w-0 truncate font-baloo"
        style={
          large
            ? { fontSize: 28, fontWeight: 700, color: Colors.inkSoft, lineHeight: 1.15 }
            : { fontSize: 19, fontWeight: 700, color: Colors.inkSoft, lineHeight: 1.4 }
        }
      >
        {title ?? `${weekdayLabel}, ${dateLabel}`}
      </h1>
      <div className="shrink-0" style={{ width: 132 }}>
        <NeuSegmented<ViewMode>
          options={[
            ["day", "Ngày"],
            ["month", "Tháng"],
          ]}
          value={viewMode}
          onChange={onViewModeChanged}
          height={38}
          main
          thumbTone={NeuTones.violet}
          label="Chế độ xem"
          selectedStyle={{ fontFamily: "var(--font-baloo)", fontSize: 13, fontWeight: 700, color: VIOLET_ON }}
          unselectedStyle={{ fontFamily: "var(--font-baloo)", fontSize: 13, fontWeight: 600, color: Colors.hint }}
        />
      </div>
    </div>
  );
}

// ─── 2. Bộ chọn ngày trong tuần ──────────────────────────────────────────────

/** Làm mờ + khoá thao tác phần nội dung khi đang chờ dữ liệu ngày mới. */
export function DaySwitchFade({ switching, children }: { switching: boolean; children: React.ReactNode }) {
  return (
    <div
      aria-busy={switching || undefined}
      style={{
        pointerEvents: switching ? "none" : undefined,
        opacity: switching ? 0.45 : 1,
        transition: "opacity 180ms ease-out",
      }}
    >
      {children}
    </div>
  );
}

const norm = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

/** 7 ngày của tuần chứa [date] (bắt đầu từ Thứ Hai). */
function weekDays(date: Date): Date[] {
  const d = norm(date);
  const wd = isoWeekday(d);
  return Array.from({ length: 7 }, (_, i) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - (wd - 1) + i));
}

/**
 * Hàng 7 ngày: bấm chip để chọn ngày; vuốt ngang (cả kéo chuột) để sang tuần
 * trước/sau; phím ←/→ đổi ngày, Shift+←/→ đổi tuần.
 */
export function WeekDaySelector({
  selectedDate,
  onDateSelected,
  isLocked,
}: {
  selectedDate: Date;
  onDateSelected: (d: Date) => void;
  /** Ngày bị khoá theo gói (Free chỉ xem N ngày gần nhất). */
  isLocked: (d: Date) => boolean;
}) {
  const days = weekDays(selectedDate);
  const weekKey = days[0].getTime();
  const todayNorm = norm(new Date()).getTime();
  const selectedNorm = norm(selectedDate).getTime();

  // Hướng trượt của lần đổi tuần gần nhất: 1 = sang tuần sau, -1 = tuần trước.
  const [dir, setDir] = useState<1 | -1>(1);
  const [prevWeek, setPrevWeek] = useState(weekKey);
  if (prevWeek !== weekKey) {
    setPrevWeek(weekKey);
    setDir(weekKey > prevWeek ? 1 : -1);
  }

  const shiftDays = (n: number) => onDateSelected(addDays(norm(selectedDate), n));

  const swipe = useHorizontalSwipe((d) => shiftDays(d < 0 ? -7 : 7));

  // Phím ←/→ (Shift = nhảy tuần). Bỏ qua khi đang gõ vào ô nhập hoặc có lớp phủ.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
      if (document.querySelector('[role="dialog"]')) return;
      const step = e.shiftKey ? 7 : 1;
      e.preventDefault();
      shiftDays(e.key === "ArrowLeft" ? -step : step);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const variants = {
    enter: (d: number) => ({ x: `${d * 100}%`, opacity: 0 }),
    center: { x: "0%", opacity: 1, transition: { duration: 0.26, ease: [0.215, 0.61, 0.355, 1] as const } },
    exit: (d: number) => ({ x: `${-d * 100}%`, opacity: 0, transition: { duration: 0.26, ease: [0.55, 0.055, 0.675, 0.19] as const } }),
  };

  return (
    <div {...swipe} style={{ touchAction: "pan-y" }}>
      {/* Clip nới rộng 12px để không cắt mất bóng neu của chip ở mép. */}
      <div className="overflow-hidden" style={{ margin: -12, padding: 12 }}>
        <div className="relative" style={{ height: 58 }}>
          <AnimatePresence initial={false} custom={dir} mode="popLayout">
            <motion.div
              key={weekKey}
              custom={dir}
              variants={variants}
              initial="enter"
              animate="center"
              exit="exit"
              className="absolute inset-x-0 top-0 flex justify-between"
              role="group"
              aria-label="Chọn ngày trong tuần"
            >
              {days.map((day) => (
                <DayChip
                  key={day.getTime()}
                  day={day}
                  isSelected={day.getTime() === selectedNorm}
                  isToday={day.getTime() === todayNorm}
                  locked={isLocked(day)}
                  onTap={() => onDateSelected(day)}
                />
              ))}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

function DayChip({
  day,
  isSelected,
  isToday,
  locked,
  onTap,
}: {
  day: Date;
  isSelected: boolean;
  isToday: boolean;
  locked: boolean;
  onTap: () => void;
}) {
  const abbr = CHIP_WEEKDAY[isoWeekday(day)] ?? "";
  const dayNum = String(day.getDate());

  if (locked) {
    // Ngày ngoài phạm vi gói Free: mờ + ổ khoá, bấm vẫn được (mở paywall).
    return (
      <NeuChip onClick={onTap} selected={false} width={40} height={58} radius={NeuRadius.tag} padding="0" label={`${abbr} ${dayNum}, cần gói Pro`}>
        <span className="flex flex-col items-center justify-center">
          <span className="font-inter" style={{ fontSize: 10, fontWeight: 600, color: Colors.lavenderIcon }}>
            {abbr}
          </span>
          <span style={{ height: 4 }} />
          <Icon name="lock_rounded" size={16} color="#B8A3DB" />
        </span>
      </NeuChip>
    );
  }

  // Chưa chọn = dayChip, chọn = violet (giữ gradient gốc).
  return (
    <NeuChip
      onClick={onTap}
      selected={isSelected}
      width={40}
      height={58}
      radius={NeuRadius.tag}
      padding="0"
      label={`${abbr} ${dayNum}${isToday ? ", hôm nay" : ""}`}
    >
      <span className="flex flex-col items-center justify-center">
        <span className="font-inter" style={{ fontSize: 10, fontWeight: 600, color: isSelected ? VIOLET_ON : Colors.ink2 }}>
          {abbr}
        </span>
        <span style={{ height: 4 }} />
        <span
          className="font-inter"
          style={{ fontSize: 16, fontWeight: 700, color: isSelected ? VIOLET_ON : isToday ? Colors.secondary : Colors.inkSoft }}
        >
          {dayNum}
        </span>
      </span>
    </NeuChip>
  );
}

// ─── 3. Card tóm tắt dinh dưỡng ngày ────────────────────────────────────────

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

// ─── 4. Nút Xem đề xuất ──────────────────────────────────────────────────────

/** PC: lời mời xem gợi ý dạng thẻ. */
export function SuggestionCard({ onOpen }: { onOpen: () => void }) {
  return (
    <NeuCard padding={18}>
      <div className="flex items-start">
        <span style={{ marginTop: 2 }}>
          <Icon name="auto_awesome_rounded" size={20} color={Colors.secondary} />
        </span>
        <span style={{ width: 10 }} />
        <div className="min-w-0 flex-1">
          <div className="font-baloo" style={SECTION_TITLE}>
            Chưa biết ăn gì tiếp?
          </div>
          <div style={{ height: 2 }} />
          <p className="font-inter" style={{ fontSize: 13, color: Colors.ink2, lineHeight: 1.45 }}>
            Snaf gợi ý món bù đúng phần calo và chất còn thiếu của ngày này.
          </p>
        </div>
      </div>
      <div style={{ height: 14 }} />
      <NeuButton tone="violetPink" height={48} onClick={onOpen}>
        <span className="font-baloo" style={BUTTON_TEXT}>
          Xem đề xuất
        </span>
      </NeuButton>
    </NeuCard>
  );
}

export function SuggestionButton({ onOpen }: { onOpen: () => void }) {
  return (
    <div className="flex justify-center">
      <NeuButton tone="violetPink" width={200} height={48} onClick={onOpen}>
        <span className="font-baloo" style={BUTTON_TEXT}>
          Xem đề xuất
        </span>
      </NeuButton>
    </div>
  );
}

// ─── 5. Danh sách bữa ăn ─────────────────────────────────────────────────────

export interface MealActions {
  onAddItem: (meal: MealEntry) => void;
  onEditItem: (meal: MealEntry, item: MealItem) => void;
}

export function MealTimeline({ meals, columns = 1, ...actions }: { meals: MealEntry[]; columns?: 1 | 2 } & MealActions) {
  const column = (items: MealEntry[]) => (
    <div className="flex min-w-0 flex-1 flex-col" style={{ gap: 14 }}>
      {items.map((m) => (
        <MealCard key={m.type} meal={m} {...actions} />
      ))}
    </div>
  );
  if (columns === 2) {
    // Đọc theo hàng: sáng | trưa, tối | phụ.
    return (
      <div className="flex items-start" style={{ gap: 14 }}>
        {column(meals.filter((_, i) => i % 2 === 0))}
        {column(meals.filter((_, i) => i % 2 === 1))}
      </div>
    );
  }
  return (
    <div className="flex flex-col" style={{ gap: 10 }}>
      {meals.map((m) => (
        <MealCard key={m.type} meal={m} {...actions} />
      ))}
    </div>
  );
}

function MealCard({ meal, onAddItem, onEditItem }: { meal: MealEntry } & MealActions) {
  const dot = (
    <span className="block shrink-0 rounded-full" style={{ width: 10, height: 10, background: MEAL_GRADIENT[meal.type] }} aria-hidden />
  );
  const name = (
    <span className="min-w-0 flex-1 truncate font-inter" style={{ fontSize: 14, fontWeight: 700, color: Colors.inkSoft }}>
      {meal.name}
    </span>
  );
  const addButton = <AddItemButton onTap={() => onAddItem(meal)} label={`Thêm món vào ${meal.name.toLowerCase()}`} />;

  // Bữa chưa ghi: 1 dòng, không hiện "0 kcal 0g 0g 0g".
  if (!meal.isFilled) {
    return (
      <NeuCard radius={18} width="100%" padding="8px 8px 8px 14px">
        <div className="flex items-center">
          {dot}
          <span style={{ width: 10 }} />
          {name}
          <span style={{ width: 8 }} />
          {addButton}
        </div>
      </NeuCard>
    );
  }

  return (
    <NeuCard radius={22} width="100%" padding="14px 14px 10px 14px">
      {/* Hàng 1: tên bữa LUÔN đủ chỗ + điểm. */}
      <div className="flex items-center" style={{ gap: 8 }}>
        {dot}
        {name}
        {meal.score && (
          <MealScoreBadge
            score={meal.score}
            onTap={() => void showMealScoreSheet({ title: `Điểm ${meal.name.toLowerCase()}`, score: meal.score! })}
          />
        )}
      </div>
      <div style={{ height: 10 }} />
      {/* Hàng 2: ảnh + tổng calo, giờ ăn, đạm/bột/béo. */}
      <div className="flex items-center">
        {meal.imageUrl && <MealPhoto url={meal.imageUrl} />}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-end" style={{ columnGap: 8 }}>
            <span className="font-inter" style={{ fontSize: 18, fontWeight: 800, color: Colors.inkSoft }}>
              {fmtThousands(meal.calories)} kcal
            </span>
            {meal.time != null && (
              <span className="font-inter" style={{ fontSize: 12, color: Colors.hint, paddingBottom: 2 }}>
                lúc {fmtTime(meal.time)}
              </span>
            )}
          </div>
          <div style={{ height: 2 }} />
          <div className="font-inter" style={{ fontSize: 12, color: Colors.ink2 }}>
            Đạm {fmtNum(meal.proteinG)}g · Bột {fmtNum(meal.carbsG)}g · Béo {fmtNum(meal.fatG)}g
          </div>
        </div>
      </div>
      <div style={{ height: 12 }} />
      <div style={{ height: 1, background: "#E7E2F0" }} />
      <div style={{ height: 4 }} />
      {meal.items.map((item) => (
        <MealItemRow key={item.id} item={item} onTap={() => onEditItem(meal, item)} />
      ))}
      <div style={{ height: 4 }} />
      <div className="flex">{addButton}</div>
    </NeuCard>
  );
}

/** Backend trả `HH:mm:ss` — timeline chỉ hiện `HH:mm`. */
const fmtTime = (raw: string) => (raw.length > 5 ? raw.slice(0, 5) : raw);

/**
 * Ảnh bữa ăn (URL ký tạm). Ảnh nhỏ cố định 64×64, tải lười + giải mã bất đồng bộ.
 * Chạm để xem toàn màn hình. Lỗi/hết hạn thì ẩn đi.
 */
function MealPhoto({ url }: { url: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    <button
      type="button"
      onClick={() => openPhotoFullScreen(url)}
      aria-label="Xem ảnh bữa ăn"
      className="neu-btn shrink-0"
      style={{ width: 64, height: 64, marginRight: 12, borderRadius: 14, overflow: "hidden", background: Colors.divider, cursor: "pointer" }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={url}
        alt="Ảnh bữa ăn"
        width={64}
        height={64}
        loading="lazy"
        decoding="async"
        draggable={false}
        onError={() => setFailed(true)}
        style={{ width: 64, height: 64, objectFit: "cover", display: "block" }}
      />
    </button>
  );
}

function openPhotoFullScreen(url: string) {
  void showDialog<void>(
    (close) => <FullScreenPhoto url={url} onClose={() => close()} />,
    { barrierColor: Alpha.black87, maxWidth: 4000 },
  );
}

function FullScreenPhoto({ url, onClose }: { url: string; onClose: () => void }) {
  const [failed, setFailed] = useState(false);
  return (
    <button
      type="button"
      onClick={onClose}
      aria-label="Đóng ảnh"
      className="neu-btn flex w-full items-center justify-center"
      style={{ display: "flex", cursor: "zoom-out", maxHeight: "calc(100dvh - 48px)" }}
    >
      {failed ? (
        <Icon name="broken_image_outlined" size={48} color="rgba(255,255,255,0.54)" />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt="Ảnh bữa ăn"
          decoding="async"
          onError={() => setFailed(true)}
          style={{ maxWidth: "100%", maxHeight: "calc(100dvh - 48px)", objectFit: "contain" }}
        />
      )}
    </button>
  );
}

// ─── Món ăn trong bữa — chạm để sửa/xoá ──────────────────────────────────────

function MealItemRow({ item, onTap }: { item: MealItem; onTap: () => void }) {
  const qtyLabel = item.quantity != null ? `${fmtNum(item.quantity)}${item.unit != null ? ` ${item.unit}` : ""}` : null;
  return (
    <button
      type="button"
      onClick={onTap}
      aria-label={`Sửa món ${item.name}`}
      className="neu-btn w-full text-left transition-colors hover:bg-black/[0.04]"
      style={{ display: "block", borderRadius: 12, cursor: "pointer" }}
    >
      <span className="flex items-center" style={{ padding: "8px 0" }}>
        <span className="min-w-0 flex-1">
          <span
            className="block font-inter"
            style={{
              fontSize: 13.5,
              fontWeight: 500,
              color: Colors.gray700,
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }}
          >
            {item.name}
          </span>
          {qtyLabel != null && (
            <span className="block font-inter" style={{ fontSize: 11.5, color: Colors.hint }}>
              {qtyLabel}
            </span>
          )}
        </span>
        <span style={{ width: 10 }} />
        <span className="font-inter" style={{ fontSize: 12.5, fontWeight: 600, color: Colors.ink2 }}>
          {item.calories.toFixed(0)} kcal
        </span>
        <span style={{ width: 2 }} />
        <Icon name="chevron_right_rounded" size={16} color={Colors.placeholder} />
      </span>
    </button>
  );
}

function AddItemButton({ onTap, label }: { onTap: () => void; label: string }) {
  const [down, setDown] = useState(false);
  // Vùng chạm cao 44px (padding vô hình), phần nhìn thấy giữ nguyên như Flutter.
  return (
    <button
      type="button"
      onClick={onTap}
      aria-label={label}
      onPointerDown={() => setDown(true)}
      onPointerUp={() => setDown(false)}
      onPointerLeave={() => setDown(false)}
      onPointerCancel={() => setDown(false)}
      className="neu-btn shrink-0"
      style={{ cursor: "pointer", padding: "7px 0", margin: "-7px 0" }}
    >
      <NeuSurface
        tone={NeuTones.dayChip}
        radius={14}
        depth={NeuDepth.s}
        flat
        inset={down}
        className="flex items-center"
        style={{ padding: "7px 12px", transition: "box-shadow 120ms ease" }}
      >
        <Icon name="add_rounded" size={15} color={Colors.violetInk} />
        <span style={{ width: 4 }} />
        <span className="font-inter" style={{ fontSize: 12, fontWeight: 700, color: Colors.violetInk }}>
          Thêm món
        </span>
      </NeuSurface>
    </button>
  );
}
