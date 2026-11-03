"use client";

// Hộp chọn ngày sinh — thay showDatePicker của Flutter (helpText "Chọn ngày
// sinh", nút "Huỷ"/"Chọn"). Dựng bằng thẻ neu, không dùng thư viện ngày.

import { useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { NeuCard } from "@/components/neu";
import { showDialog } from "@/components/overlay/overlay";
import { TextButton } from "@/components/overlay/NeuDialogShell";
import { NeuTones } from "@/lib/neu";
import { Colors } from "@/lib/colors";

const WEEKDAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const pad = (n: number) => String(n).padStart(2, "0");
const fmt = (d: Date) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
const sameDay = (a: Date, b: Date) => a.getTime() === b.getTime();

/** Mở hộp chọn ngày; trả về ngày đã chọn hoặc undefined nếu huỷ. */
export function showDobPicker(opts: { initial: Date; first: Date; last: Date }) {
  return showDialog<Date>((close) => <DobPicker {...opts} onClose={close} />, { maxWidth: 360 });
}

function DobPicker({ initial, first, last, onClose }: { initial: Date; first: Date; last: Date; onClose: (d?: Date) => void }) {
  const clamp = (d: Date) => (d < first ? first : d > last ? last : d);
  const start = clamp(startOfDay(initial));
  const [selected, setSelected] = useState<Date>(start);
  const [view, setView] = useState({ y: start.getFullYear(), m: start.getMonth() });
  const [yearMode, setYearMode] = useState(false);
  const today = startOfDay(new Date());

  const canPrev = view.y > first.getFullYear() || (view.y === first.getFullYear() && view.m > first.getMonth());
  const canNext = view.y < last.getFullYear() || (view.y === last.getFullYear() && view.m < last.getMonth());
  const shift = (delta: number) => {
    const d = new Date(view.y, view.m + delta, 1);
    setView({ y: d.getFullYear(), m: d.getMonth() });
  };

  const offset = (new Date(view.y, view.m, 1).getDay() + 6) % 7; // Thứ Hai đầu tuần
  const daysInMonth = new Date(view.y, view.m + 1, 0).getDate();
  const cells: (number | null)[] = [...Array(offset).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  const years = Array.from({ length: last.getFullYear() - first.getFullYear() + 1 }, (_, i) => last.getFullYear() - i);

  return (
    <NeuCard raised padding={0} radius={28} tone={NeuTones.mainWhite} className="overflow-hidden">
      <div role="group" aria-label="Chọn ngày sinh">
        <div style={{ padding: "20px 24px 12px" }}>
          <div className="font-inter text-[12px] font-medium" style={{ color: Colors.ink2 }}>
            Chọn ngày sinh
          </div>
          <div className="mt-1 font-baloo text-[28px] font-bold leading-[1.2]" style={{ color: Colors.inkSoft }} aria-live="polite">
            {fmt(selected)}
          </div>
        </div>
        <div style={{ height: 1, background: Colors.lavenderLine }} />
        <div className="flex items-center" style={{ padding: "8px 12px 0 20px" }}>
          <button
            type="button"
            onClick={() => setYearMode((v) => !v)}
            aria-expanded={yearMode}
            aria-label={`Tháng ${view.m + 1} năm ${view.y}, chọn năm`}
            className="flex min-h-11 items-center rounded-full px-1 font-inter text-[14px] font-semibold transition-colors hover:bg-black/[0.04]"
            style={{ color: Colors.inkSoft, cursor: "pointer" }}
          >
            Tháng {view.m + 1}, {view.y}
            <Icon name="keyboard_arrow_down_rounded" size={20} style={{ transform: yearMode ? "rotate(180deg)" : undefined, transition: "transform 200ms" }} />
          </button>
          <span className="flex-1" />
          {!yearMode && (
            <>
              <NavButton label="Tháng trước" icon="chevron_left_rounded" disabled={!canPrev} onClick={() => shift(-1)} />
              <NavButton label="Tháng sau" icon="chevron_right_rounded" disabled={!canNext} onClick={() => shift(1)} />
            </>
          )}
        </div>
        {yearMode ? (
          <div className="grid grid-cols-3 gap-y-1 overflow-y-auto" style={{ height: 264, padding: "8px 16px" }}>
            {years.map((y) => (
              <button
                key={y}
                type="button"
                onClick={() => {
                  setView((v) => {
                    const d = new Date(y, v.m, 1);
                    // giữ trong biên [first, last]
                    const lo = new Date(first.getFullYear(), first.getMonth(), 1);
                    const hi = new Date(last.getFullYear(), last.getMonth(), 1);
                    const c = d < lo ? lo : d > hi ? hi : d;
                    return { y: c.getFullYear(), m: c.getMonth() };
                  });
                  setYearMode(false);
                }}
                className="mx-auto flex items-center justify-center rounded-full font-inter text-[14px]"
                style={{
                  height: 36,
                  width: 72,
                  cursor: "pointer",
                  background: y === view.y ? Colors.violetInk : "transparent",
                  color: y === view.y ? Colors.white : Colors.inkSoft,
                  fontWeight: y === view.y ? 700 : 400,
                }}
              >
                {y}
              </button>
            ))}
          </div>
        ) : (
          <div style={{ padding: "4px 12px 0", height: 264 }}>
            <div className="grid grid-cols-7">
              {WEEKDAYS.map((w) => (
                <span key={w} className="flex h-8 items-center justify-center font-inter text-[12px] font-medium" style={{ color: Colors.ink2 }}>
                  {w}
                </span>
              ))}
            </div>
            <div className="grid grid-cols-7" role="grid">
              {cells.map((day, i) => {
                if (day == null) return <span key={`b${i}`} style={{ height: 40 }} />;
                const date = new Date(view.y, view.m, day);
                const disabled = date < first || date > last;
                const isSel = sameDay(date, selected);
                const isToday = sameDay(date, today);
                return (
                  <button
                    key={day}
                    type="button"
                    disabled={disabled}
                    aria-pressed={isSel}
                    aria-label={`${day} tháng ${view.m + 1} năm ${view.y}`}
                    onClick={() => setSelected(date)}
                    className="mx-auto flex items-center justify-center rounded-full font-inter text-[13px] disabled:opacity-40"
                    style={{
                      width: 40,
                      height: 40,
                      cursor: disabled ? "default" : "pointer",
                      background: isSel ? Colors.violetInk : "transparent",
                      color: isSel ? Colors.white : Colors.inkSoft,
                      fontWeight: isSel ? 700 : 400,
                      border: isToday && !isSel ? `1px solid ${Colors.violetInk}` : "1px solid transparent",
                    }}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>
        )}
        <div className="flex justify-end gap-2" style={{ padding: "8px 16px 12px" }}>
          <TextButton color={Colors.ink2} onClick={() => onClose()}>
            Huỷ
          </TextButton>
          <TextButton color={Colors.violetInk} onClick={() => onClose(selected)}>
            Chọn
          </TextButton>
        </div>
      </div>
    </NeuCard>
  );
}

function NavButton({ label, icon, disabled, onClick }: { label: string; icon: "chevron_left_rounded" | "chevron_right_rounded"; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-black/[0.05] disabled:opacity-30"
      style={{ cursor: disabled ? "default" : "pointer" }}
    >
      <Icon name={icon} size={24} color={Colors.inkSoft} />
    </button>
  );
}
