"use client";

// Chế độ Tháng của tab Stats — port lib/widgets/stats/month_overview.dart:
// lịch cả tháng (mỗi ngày một vòng tiến độ calo so với mục tiêu) + thẻ tổng quan.

import { AnimatePresence, motion } from "motion/react";
import { Icon, type IconName } from "@/components/icons/Icon";
import { NeuCard, NeuIconButton } from "@/components/neu";
import { useElementWidth } from "@/components/pro/useElementWidth";
import { ApiError } from "@/lib/api/client";
import { qk, queryClient, useNutritionMonth } from "@/lib/query";
import { WIDE_CONTENT_WIDTH, monthKey } from "./statsUtil";
import { Colors } from "@/lib/colors";
import { T } from "./monthLevels";
import { CalendarGrid, Legend } from "./MonthCalendar";
import { MessageCard, MonthSummaryCard, SummarySkeleton } from "./MonthSummary";

const MIN_MONTH = { year: 2020, month: 1 };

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
