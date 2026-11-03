"use client";

// Chế độ Tháng của tab Stats — port lib/widgets/stats/month_overview.dart:
// lịch cả tháng (mỗi ngày một vòng tiến độ calo so với mục tiêu) + thẻ tổng quan.

import { AnimatePresence, motion } from "motion/react";
import { Icon, type IconName } from "@/components/icons/Icon";
import { NeuButton, NeuCard, NeuIconButton, NeuSurface } from "@/components/neu";
import { Spinner } from "@/components/neu/Spinner";
import { useElementWidth } from "@/components/pro/useElementWidth";
import { ApiError } from "@/lib/api/client";
import { dayHasData, type MonthDaySummary, type NutritionMonthData } from "@/lib/api/models";
import { parseApiDate } from "@/lib/format";
import { qk, queryClient, useNutritionMonth } from "@/lib/query";
import { NeuDepth, NeuTones, withAlpha } from "@/lib/neu";
import { clamp, FitBox, isoWeekday, useHorizontalSwipe, useTween, WIDE_CONTENT_WIDTH, monthKey } from "./statsUtil";
import { Colors, Alpha } from "@/lib/colors";

// ─── Mức calo của 1 ngày so với mục tiêu ──────────────────────────────────────

type DayLevel = "under" | "onTarget" | "over" | "logged";

const LEVELS: Record<DayLevel, { label: string; color: string }> = {
  under: { label: "Thiếu", color: Colors.warning },
  onTarget: { label: "Đạt", color: Colors.success },
  over: { label: "Vượt", color: "#F43F5E" },
  /** Có ghi nhưng hồ sơ chưa có mục tiêu để so. */
  logged: { label: "Đã ghi", color: Colors.violet400 },
};

/** Đạt = trong khoảng 85%–110% mục tiêu calo. */
function levelOf(calories: number, target: number | null | undefined): DayLevel {
  if (target == null || target <= 0) return "logged";
  const ratio = calories / target;
  if (ratio < 0.85) return "under";
  if (ratio > 1.1) return "over";
  return "onTarget";
}

const MIN_MONTH = { year: 2020, month: 1 };

const fmt0 = (v: number) => String(Math.round(v));
const fmt1 = (v: number) => (v === Math.round(v) ? v.toFixed(0) : v.toFixed(1));

const T = {
  month: { fontSize: 17, fontWeight: 700, color: Colors.inkSoft } as React.CSSProperties,
  weekday: { fontSize: 11, fontWeight: 600, color: Colors.hint } as React.CSSProperties,
  cardTitle: { fontSize: 13, fontWeight: 600, color: Colors.inkSubtle } as React.CSSProperties,
  statValue: { fontSize: 22, fontWeight: 700, color: Colors.inkSoft, lineHeight: 1.1 } as React.CSSProperties,
  statUnit: { fontSize: 11, fontWeight: 500, color: Colors.hint } as React.CSSProperties,
  statLabel: { fontSize: 11.5, fontWeight: 500, color: Colors.ink2 } as React.CSSProperties,
  body: { fontSize: 13, fontWeight: 500, color: Colors.ink2, lineHeight: 1.4 } as React.CSSProperties,
  bodyStrong: { fontSize: 13, fontWeight: 700, color: Colors.inkSoft } as React.CSSProperties,
  legend: { fontSize: 11.5, fontWeight: 500, color: Colors.ink2 } as React.CSSProperties,
};

export interface MonthOverviewProps {
  /** Ngày bất kỳ trong tháng đang xem. */
  month: Date;
  selectedDate: Date;
  onMonthChanged: (month: Date) => void;
  onDaySelected: (date: Date) => void;
  /** Bấm vào ngày bị khoá theo gói (mở paywall). */
  onLockedTap: () => void;
}

export function MonthOverview({ month, selectedDate, onMonthChanged, onDaySelected, onLockedTap }: MonthOverviewProps) {
  const key = monthKey(month);
  const q = useNutritionMonth(key);
  // placeholderData giữ tháng cũ khi chuyển tháng — coi như chưa có dữ liệu (như
  // provider family mới của Flutter).
  const data = q.isPlaceholderData ? undefined : q.data;
  const [wrapRef, width] = useElementWidth<HTMLDivElement>();

  const now = new Date();
  const canNext = key < new Date(now.getFullYear(), now.getMonth(), 1);
  const canPrev = key > new Date(MIN_MONTH.year, MIN_MONTH.month - 1, 1);

  const shift = (delta: number) => {
    if (delta > 0 ? !canNext : !canPrev) return;
    onMonthChanged(new Date(key.getFullYear(), key.getMonth() + delta, 1));
  };

  const nav = (
    <MonthNav month={key} onPrev={canPrev ? () => shift(-1) : undefined} onNext={canNext ? () => shift(1) : undefined} />
  );

  const calendar = (
    <NeuCard raised padding="14px 12px 12px 12px">
      <CalendarGrid
        month={key}
        data={data}
        selectedDate={selectedDate}
        onDaySelected={onDaySelected}
        onLockedTap={onLockedTap}
        onSwipe={shift}
      />
      <div style={{ height: 10 }} />
      <Legend />
    </NeuCard>
  );

  let summary: React.ReactNode;
  if (q.isError && !data) {
    const e = q.error;
    summary = (
      <MessageCard
        icon="cloud_off_rounded"
        message={e instanceof ApiError ? e.friendlyMessage : "Không tải được dữ liệu tháng này."}
        actionLabel="Thử lại"
        onAction={() => void queryClient.invalidateQueries({ queryKey: qk.month(key) })}
      />
    );
  } else if (!data) {
    summary = <SummarySkeleton />;
  } else {
    summary = <MonthSummaryCard data={data} />;
  }

  // Màn rộng: lịch trái | tổng quan phải.
  const wide = width >= WIDE_CONTENT_WIDTH;
  return (
    <div ref={wrapRef}>
      {wide ? (
        <div className="flex items-start">
          <div className="flex min-w-0 flex-col" style={{ flex: 5, gap: 14 }}>
            {nav}
            {calendar}
          </div>
          <span style={{ width: 32 }} />
          <div className="min-w-0" style={{ flex: 5 }}>
            {summary}
          </div>
        </div>
      ) : (
        <div className="flex flex-col">
          {nav}
          <div style={{ height: 14 }} />
          {calendar}
          <div style={{ height: 18 }} />
          {summary}
        </div>
      )}
    </div>
  );
}

// ─── Thanh chuyển tháng ───────────────────────────────────────────────────────

function MonthNav({ month, onPrev, onNext }: { month: Date; onPrev?: () => void; onNext?: () => void }) {
  const arrow = (icon: IconName, onTap: (() => void) | undefined, tip: string) => (
    <span style={{ opacity: onTap ? 1 : 0.35 }}>
      <NeuIconButton tone="dayChip" size={38} label={tip} onClick={onTap}>
        <Icon name={icon} size={22} color={Colors.secondary} />
      </NeuIconButton>
    </span>
  );
  const label = `Tháng ${month.getMonth() + 1}, ${month.getFullYear()}`;
  return (
    <div className="flex items-start">
      {arrow("chevron_left_rounded", onPrev, "Tháng trước")}
      <div className="relative flex-1" style={{ height: 38 }} aria-live="polite">
        <AnimatePresence initial={false} mode="popLayout">
          <motion.div
            key={label}
            className="absolute inset-0 flex items-center justify-center text-center font-baloo"
            style={T.month}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            {label}
          </motion.div>
        </AnimatePresence>
      </div>
      {arrow("chevron_right_rounded", onNext, "Tháng sau")}
    </div>
  );
}

// ─── Lưới lịch ────────────────────────────────────────────────────────────────

const WEEKDAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

function CalendarGrid({
  month,
  data,
  selectedDate,
  onDaySelected,
  onLockedTap,
  onSwipe,
}: {
  month: Date;
  data: NutritionMonthData | undefined;
  selectedDate: Date;
  onDaySelected: (d: Date) => void;
  onLockedTap: () => void;
  onSwipe: (delta: number) => void;
}) {
  const swipe = useHorizontalSwipe((dir) => onSwipe(dir));
  const [gridRef, gridWidth] = useElementWidth<HTMLDivElement>();
  const y = month.getFullYear();
  const m = month.getMonth();
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const leading = isoWeekday(month) - 1; // tuần bắt đầu từ Thứ Hai
  const rows = Math.ceil((leading + daysInMonth) / 7);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const selected = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate()).getTime();
  const byDay = new Map<number, MonthDaySummary>();
  if (data) for (const d of data.days) byDay.set(parseApiDate(d.date).getDate(), d);
  const target = data?.targets?.calories ?? null;
  // Mỗi ô: AspectRatio 1 với padding 2.5 → vòng vẽ có cạnh = cột − 5.
  const cellSize = gridWidth > 0 ? gridWidth / 7 - 5 : 0;

  const cells: React.ReactNode[] = [];
  for (let i = 0; i < rows * 7; i++) {
    const dayNum = i - leading + 1;
    if (dayNum < 1 || dayNum > daysInMonth) {
      cells.push(<div key={i} style={{ aspectRatio: "1" }} />);
      continue;
    }
    const date = new Date(y, m, dayNum);
    const summary = byDay.get(dayNum);
    const locked = summary?.locked ?? false;
    cells.push(
      <div key={i} style={{ aspectRatio: "1", padding: 2.5 }}>
        <DayCell
          date={date}
          summary={summary}
          targetCalories={target}
          isToday={date.getTime() === today}
          isSelected={date.getTime() === selected}
          isFuture={date.getTime() > today}
          size={cellSize}
          onTap={locked ? onLockedTap : () => onDaySelected(date)}
        />
      </div>,
    );
  }

  return (
    <div {...swipe} style={{ touchAction: "pan-y" }}>
      <div className="grid grid-cols-7">
        {WEEKDAYS.map((w) => (
          <div key={w} className="text-center font-inter" style={T.weekday}>
            {w}
          </div>
        ))}
      </div>
      <div style={{ height: 6 }} />
      {/* Dữ liệu chưa về → lịch vẫn hiện số ngày, mờ nhẹ. */}
      <div
        ref={gridRef}
        className="grid grid-cols-7"
        style={{ opacity: data ? 1 : 0.55, transition: "opacity 180ms ease" }}
      >
        {cells}
      </div>
    </div>
  );
}

function DayCell({
  date,
  summary,
  targetCalories,
  isToday,
  isSelected,
  isFuture,
  size,
  onTap,
}: {
  date: Date;
  summary: MonthDaySummary | undefined;
  targetCalories: number | null;
  isToday: boolean;
  isSelected: boolean;
  isFuture: boolean;
  size: number;
  onTap: () => void;
}) {
  const locked = summary?.locked ?? false;
  const hasData = summary ? dayHasData(summary) : false;
  const calories = summary?.totals?.calories ?? 0;
  const level = hasData ? levelOf(calories, targetCalories) : null;
  const target = targetCalories;
  const progress = !hasData ? 0 : target == null || target <= 0 ? 1 : clamp(calories / target, 0.06, 1);

  const numberColor = locked || isFuture ? Colors.lockedGray : isSelected ? Colors.white : isToday ? Colors.secondary : Colors.inkSoft;

  let label = `Ngày ${date.getDate()}`;
  if (locked) label += ", cần gói Pro";
  else if (hasData) label += `, ${fmt0(calories)} kcal, ${LEVELS[level as DayLevel].label}`;
  else if (!isFuture) label += ", chưa ghi";

  return (
    <button
      type="button"
      onClick={onTap}
      disabled={isFuture}
      aria-label={label}
      aria-pressed={isSelected}
      aria-current={isToday ? "date" : undefined}
      className="neu-btn relative h-full w-full items-center justify-center"
      style={{ display: "flex", cursor: isFuture ? "default" : "pointer", borderRadius: "50%" }}
    >
      {size > 0 && (
        <DayRing
          size={size}
          progress={progress}
          color={level ? LEVELS[level].color : null}
          fill={isSelected ? Colors.secondary : null}
          todayOutline={isToday && !isSelected}
        />
      )}
      <span className="relative flex items-center justify-center">
        {locked ? (
          <Icon name="lock_rounded" size={13} color={Colors.lockedGray} />
        ) : (
          <span
            className="font-baloo"
            style={{ fontSize: 14.5, fontWeight: isToday || isSelected ? 800 : 600, color: numberColor, lineHeight: 1 }}
          >
            {date.getDate()}
          </span>
        )}
      </span>
    </button>
  );
}

/** Vòng tiến độ calo quanh số ngày: rãnh nhạt + cung màu theo mức đạt. */
function DayRing({
  size,
  progress,
  color,
  fill,
  todayOutline,
}: {
  size: number;
  progress: number;
  color: string | null;
  fill: string | null;
  todayOutline: boolean;
}) {
  const c = size / 2;
  const stroke = Math.max(2.5, size * 0.075);
  const radius = size / 2 - stroke / 2 - 0.5;
  const circ = 2 * Math.PI * radius;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="absolute" aria-hidden>
      {fill ? (
        <circle cx={c} cy={c} r={radius - stroke} fill={fill} />
      ) : todayOutline ? (
        <circle cx={c} cy={c} r={radius - stroke} fill={Alpha.violet122} />
      ) : null}
      {color && progress > 0 && (
        <>
          <circle cx={c} cy={c} r={radius} fill="none" stroke={withAlpha(color, 0.18)} strokeWidth={stroke} />
          <circle
            cx={c}
            cy={c}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${circ * progress} ${circ}`}
            transform={`rotate(-90 ${c} ${c})`}
          />
        </>
      )}
    </svg>
  );
}

function Legend() {
  const item = (l: DayLevel) => (
    <span key={l} className="inline-flex items-center">
      <span className="block rounded-full" style={{ width: 8, height: 8, background: LEVELS[l].color }} />
      <span style={{ width: 5 }} />
      <span className="font-inter" style={T.legend}>
        {LEVELS[l].label}
      </span>
    </span>
  );
  return (
    <div className="flex flex-wrap justify-center" style={{ columnGap: 16, rowGap: 4 }}>
      {item("onTarget")}
      {item("under")}
      {item("over")}
    </div>
  );
}

// ─── Thẻ tổng quan tháng ──────────────────────────────────────────────────────

function weightText(weights: number[]): string {
  const first = weights[0];
  const last = weights[weights.length - 1];
  if (weights.length === 1) return `${fmt1(last)} kg`;
  const diff = last - first;
  const sign = diff > 0 ? "+" : "";
  const change = Math.abs(diff) < 0.05 ? "không đổi" : `${sign}${fmt1(diff)} kg`;
  return `${fmt1(first)} → ${fmt1(last)} kg (${change})`;
}

function MonthSummaryCard({ data }: { data: NutritionMonthData }) {
  if (data.loggedDays === 0) {
    return (
      <MessageCard
        icon="event_note_rounded"
        message={"Tháng này chưa ghi bữa ăn nào.\nBấm vào một ngày trên lịch để bắt đầu ghi."}
      />
    );
  }

  const targets = data.targets;
  const avg = data.average;
  const [yy, mm] = data.month.split("-").map(Number);
  const monthNum = mm;
  const now = new Date();
  const isCurrentMonth = yy === now.getFullYear() && mm === now.getMonth() + 1;
  // Tháng hiện tại chỉ tính tới hôm nay, không tính các ngày chưa tới.
  const countable = isCurrentMonth ? now.getDate() : data.days.length;
  const onTargetDays =
    targets == null
      ? null
      : data.days.filter((d) => dayHasData(d) && levelOf(d.totals?.calories ?? 0, targets.calories) === "onTarget").length;
  const weights = data.days.filter((d) => d.weightKg != null).map((d) => d.weightKg as number);

  return (
    <NeuCard tone={NeuTones.lavenderCard} padding={18}>
      <div className="font-inter" style={T.cardTitle}>
        Tổng quan tháng {monthNum}
      </div>
      <div style={{ height: 14 }} />
      <div className="flex" style={{ gap: 10 }}>
        <StatTile value={String(data.loggedDays)} unit={`/${countable} ngày`} label="Đã ghi" />
        <StatTile
          value={fmt0(avg.calories)}
          unit={targets ? `/${fmt0(targets.calories)} kcal` : "kcal"}
          label="TB mỗi ngày"
        />
        {onTargetDays != null && (
          <StatTile value={String(onTargetDays)} unit="ngày" label="Đạt mục tiêu" valueColor={LEVELS.onTarget.color} />
        )}
      </div>
      <div style={{ height: 18 }} />
      <div className="font-inter" style={T.cardTitle}>
        Trung bình mỗi ngày đã ghi
      </div>
      <div style={{ height: 10 }} />
      <MacroBar label="Chất béo" value={avg.fatG} target={targets?.fatG} color={Colors.amber400} />
      <div style={{ height: 10 }} />
      <MacroBar label="Tinh bột" value={avg.carbsG} target={targets?.carbsG} color={Colors.emerald400} />
      <div style={{ height: 10 }} />
      <MacroBar label="Protein" value={avg.proteinG} target={targets?.proteinG} color={Colors.violet400} />
      <div style={{ height: 16 }} />
      <InfoRow icon="local_fire_department_rounded" label="Tổng calo cả tháng" value={`${fmt0(data.totals.calories)} kcal`} />
      {weights.length > 0 && (
        <>
          <div style={{ height: 8 }} />
          <InfoRow icon="monitor_weight_rounded" label="Cân nặng" value={weightText(weights)} />
        </>
      )}
    </NeuCard>
  );
}

function StatTile({ value, unit, label, valueColor }: { value: string; unit: string; label: string; valueColor?: string }) {
  return (
    <div className="min-w-0" style={{ flex: 1 }}>
      <NeuSurface tone={NeuTones.mainWhite} radius={18} depth={NeuDepth.s} flat style={{ padding: "12px 10px 10px 10px" }}>
        <FitBox>
          <span className="font-baloo" style={{ ...T.statValue, color: valueColor ?? Colors.inkSoft, display: "block", whiteSpace: "nowrap" }}>
            {value}
          </span>
        </FitBox>
        <div className="truncate font-inter" style={T.statUnit}>
          {unit}
        </div>
        <div style={{ height: 6 }} />
        <div className="truncate font-inter" style={T.statLabel}>
          {label}
        </div>
      </NeuSurface>
    </div>
  );
}

function MacroBar({ label, value, target, color }: { label: string; value: number; target?: number | null; color: string }) {
  const ratio = target == null || target <= 0 ? 0 : clamp(value / target, 0, 1);
  const v = useTween(ratio, 450);
  return (
    <div>
      <div className="flex">
        <span className="flex-1 font-inter" style={T.body}>
          {label}
        </span>
        <span className="font-inter" style={T.bodyStrong}>
          {target != null ? `${fmt0(value)}/${fmt0(target)}g` : `${fmt0(value)}g`}
        </span>
      </div>
      <div style={{ height: 5 }} />
      <div className="relative overflow-hidden" style={{ height: 8, borderRadius: 6, background: withAlpha(color, 0.18) }}>
        <div className="absolute inset-y-0 left-0" style={{ width: `${v * 100}%`, background: color, borderRadius: 6 }} />
      </div>
    </div>
  );
}

function InfoRow({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  return (
    <div className="flex items-center">
      <Icon name={icon} size={18} color={Colors.violet400} />
      <span style={{ width: 8 }} />
      <span className="flex-1 font-inter" style={T.body}>
        {label}
      </span>
      <span style={{ width: 8 }} />
      <span className="min-w-0 text-right font-inter" style={T.bodyStrong}>
        {value}
      </span>
    </div>
  );
}

function MessageCard({
  icon,
  message,
  actionLabel,
  onAction,
}: {
  icon: IconName;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <NeuCard tone={NeuTones.lavenderCard} padding="26px 20px">
      <div className="flex flex-col items-center">
        <Icon name={icon} size={34} color={Colors.violet400} />
        <div style={{ height: 10 }} />
        <p className="whitespace-pre-line text-center font-inter" style={T.body}>
          {message}
        </p>
        {actionLabel && (
          <>
            <div style={{ height: 14 }} />
            <NeuButton tone="violetPink" width={150} height={44} onClick={onAction}>
              <span className="font-baloo" style={{ fontSize: 15, fontWeight: 700 }}>
                {actionLabel}
              </span>
            </NeuButton>
          </>
        )}
      </div>
    </NeuCard>
  );
}

function SummarySkeleton() {
  return (
    <NeuCard tone={NeuTones.lavenderCard} padding="54px 20px">
      <div className="flex justify-center">
        <Spinner size={26} stroke={3} color={Colors.violet400} />
      </div>
    </NeuCard>
  );
}
