"use client";

// Lịch tháng: lưới ngày với vòng tiến độ calo + chú thích màu.

import { Icon } from "@/components/icons/Icon";
import { useElementWidth } from "@/components/pro/useElementWidth";
import { dayHasData, type MonthDaySummary, type NutritionMonthData } from "@/lib/api/models";
import { parseApiDate } from "@/lib/format";
import { withAlpha } from "@/lib/neu";
import { clamp, isoWeekday, useHorizontalSwipe } from "./statsUtil";
import { Colors, Alpha } from "@/lib/colors";
import { fmt0, LEVELS, levelOf, T, type DayLevel } from "./monthLevels";

const WEEKDAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

export function CalendarGrid({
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

export function Legend() {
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
