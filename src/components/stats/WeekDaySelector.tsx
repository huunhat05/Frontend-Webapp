"use client";

// Bộ chọn 7 ngày trong tuần của StatsScreen.

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Icon } from "@/components/icons/Icon";
import { NeuChip } from "@/components/neu";
import { addDays } from "@/lib/format";
import { NeuRadius, NeuTones } from "@/lib/neu";
import { Colors } from "@/lib/colors";
import { isoWeekday, useHorizontalSwipe } from "./statsUtil";

const VIOLET_ON = NeuTones.violet.onColor;

const CHIP_WEEKDAY: Record<number, string> = { 1: "TH 2", 2: "TH 3", 3: "TH 4", 4: "TH 5", 5: "TH 6", 6: "TH 7", 7: "CN" };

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
