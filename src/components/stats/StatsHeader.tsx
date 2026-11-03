"use client";

// Header, trạng thái lỗi, làm mờ khi đổi ngày và lời mời xem đề xuất của StatsScreen.

import { Icon } from "@/components/icons/Icon";
import { NeuButton, NeuCard, NeuSegmented } from "@/components/neu";
import { NeuTones } from "@/lib/neu";
import { Colors } from "@/lib/colors";
import { isoWeekday } from "./statsUtil";
import { BUTTON_TEXT, SECTION_TITLE } from "./statsStyles";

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
