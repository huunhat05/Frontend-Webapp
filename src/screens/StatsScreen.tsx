"use client";

// Tab Thống kê — port lib/screens/main/stats_screen.dart.
// Chế độ Ngày: chọn ngày trong tuần, tổng quan calo/macro + cân nặng, gợi ý, các
// bữa ăn (thêm/sửa/xoá món). Chế độ Tháng: lịch + tổng quan tháng (MonthOverview).
// Trạng thái ngày (NutritionDayNotifier) = useNutritionDay(selectedDate) +
// prefetch ±1 ngày; đổi sang ngày chưa có cache thì giữ dữ liệu cũ, mờ + khoá.

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Spinner } from "@/components/neu/Spinner";
import { BOTTOM_NAV_SPACE } from "@/components/nav/MainShell";
import { showMealItemFormSheet } from "@/components/nutrition/MealItemFormSheet";
import { showSuggestionsSheet } from "@/components/nutrition/SuggestionsSheet";
import { showPaywall } from "@/components/pro/Paywall";
import { MonthOverview } from "@/components/stats/MonthOverview";
import { refreshNutritionDay } from "@/components/stats/refresh";
import {
  DailySummaryCard,
  DaySwitchFade,
  ErrorView,
  HeaderRow,
  MealTimeline,
  SECTION_TITLE,
  SuggestionButton,
  SuggestionCard,
  WeekDaySelector,
  type ViewMode,
} from "@/components/stats/StatsParts";
import { fmtNum, monthKey, parseDecimal, WIDE_CONTENT_WIDTH } from "@/components/stats/statsUtil";
import { useElementWidth } from "@/components/pro/useElementWidth";
import { toast } from "@/components/Toast";
import { ApiError, errorMessage } from "@/lib/api/client";
import { nutritionApi, profileApi } from "@/lib/api/endpoints";
import { canViewDate, type MealEntry, type MealItem } from "@/lib/api/models";
import { sameDay, startOfDay } from "@/lib/format";
import { qk, queryClient, useEntitlements, useNutritionDay } from "@/lib/query";
import { useBreakpoint } from "@/lib/useBreakpoint";
import { Colors } from "@/lib/colors";

/** Bề ngang tối thiểu của cột bữa ăn (bản PC) để xếp được lưới 2 cột. */
const MEAL_GRID_MIN_WIDTH = 600;

export function StatsScreen() {
  const router = useRouter();
  const { isWide, isDesktop } = useBreakpoint();
  const ent = useEntitlements().data;
  const [wrapRef, width] = useElementWidth<HTMLDivElement>();

  const [viewMode, setViewMode] = useState<ViewMode>("day");
  /** Tháng đang xem ở chế độ Tháng (ngày 1 của tháng). */
  const [monthCursor, setMonthCursor] = useState(() => monthKey(new Date()));
  const [selectedDate, setSelectedDate] = useState(() => startOfDay(new Date()));

  const day = useNutritionDay(selectedDate);
  const data = day.data;
  /** true khi vừa đổi sang ngày chưa có trong cache: [data] vẫn là của ngày trước. */
  const isSwitching = day.isPlaceholderData;

  // ── Cân nặng ──
  const [weightText, setWeightText] = useState("");
  const [weightLoadedFor, setWeightLoadedFor] = useState<Date | null>(null);
  const [savingWeight, setSavingWeight] = useState(false);
  // Đang chờ dữ liệu ngày mới → data vẫn của ngày cũ, chưa sync.
  if (data && !isSwitching && !(weightLoadedFor && sameDay(weightLoadedFor, selectedDate))) {
    setWeightLoadedFor(selectedDate);
    setWeightText(data.weightKg != null ? fmtNum(data.weightKg) : "");
  }

  const saveWeight = async (text: string, date: Date) => {
    const trimmed = text.trim();
    if (!trimmed || savingWeight) return;
    const value = parseDecimal(trimmed);
    if (value === null || value < 30 || value > 300) {
      toast.error("Cân nặng phải từ 30 đến 300 kg.");
      return;
    }
    setSavingWeight(true);
    try {
      await profileApi.updateWeight(date, value);
      // Refresh cả hồ sơ (health_profiles.weight_kg có thể đổi) lẫn ngày đang xem.
      await Promise.all([queryClient.invalidateQueries({ queryKey: qk.profile }), refreshNutritionDay(date)]);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setSavingWeight(false);
    }
  };

  // ── Chọn ngày ──
  const selectDate = useCallback(
    (date: Date) => {
      // Gói Free: ngày ngoài historyDays → mời nâng cấp, không gọi API.
      if (ent && !canViewDate(ent, date)) {
        void showPaywall("history", router.push);
        return;
      }
      const next = startOfDay(date);
      // Quay lại ngày đã xem: hiện cache ngay, tải lại ngầm để luôn đúng.
      void queryClient.invalidateQueries({ queryKey: qk.day(next), refetchType: "none" });
      setSelectedDate(next);
    },
    [ent, router.push],
  );

  // Ngày cuối cùng tải thành công — để quay lại khi ngày mới tải lỗi.
  const lastGood = useRef<Date | null>(null);
  useEffect(() => {
    if (day.isSuccess && !day.isPlaceholderData) lastGood.current = selectedDate;
  }, [day.isSuccess, day.isPlaceholderData, selectedDate]);

  useEffect(() => {
    if (!day.isError) return;
    const back = lastGood.current;
    if (!back || sameDay(back, selectedDate)) return;
    // Không tải được → quay lại ngày trước để UI không kẹt ở trạng thái mờ.
    setSelectedDate(back);
    const e = day.error;
    if (e instanceof ApiError && e.code === "pro_required") void showPaywall("history", router.push);
    else toast.error(e instanceof ApiError ? e.friendlyMessage : "Không tải được dữ liệu ngày này, vui lòng thử lại.");
  }, [day.isError, day.error, selectedDate, router.push]);

  // Tải trước ngày liền kề để bấm sang là có dữ liệu ngay.
  const loadedOk = day.isSuccess && !day.isPlaceholderData;
  useEffect(() => {
    if (!loadedOk) return;
    for (const delta of [-1, 1]) {
      const d = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate() + delta);
      if (ent && !canViewDate(ent, d)) continue;
      void queryClient.prefetchQuery({ queryKey: qk.day(d), queryFn: () => nutritionApi.day(d) });
    }
  }, [loadedOk, selectedDate, ent]);

  const changeViewMode = (mode: ViewMode) => {
    if (mode === viewMode) return;
    if (mode === "month") {
      // Mở lịch ở tháng của ngày đang xem; tải lại để thấy món vừa thêm/sửa.
      setMonthCursor(monthKey(selectedDate));
      void queryClient.invalidateQueries({ queryKey: qk.monthAll });
    }
    setViewMode(mode);
  };

  /** Bấm một ngày trên lịch tháng → về chế độ Ngày của ngày đó. */
  const openDayFromMonth = (date: Date) => {
    setViewMode("day");
    selectDate(date);
  };

  const openAdd = (meal: MealEntry) => void showMealItemFormSheet({ meal, selectedDate });
  const openEdit = (meal: MealEntry, item: MealItem) => void showMealItemFormSheet({ meal, selectedDate, existingItem: item });
  const openSuggestions = () => void showSuggestionsSheet({ date: selectedDate, navigate: router.push });

  // ── Render ──
  let content: React.ReactNode;
  if (!data) {
    content = day.isError ? (
      <ErrorView
        message={day.error instanceof ApiError ? day.error.friendlyMessage : "Không tải được dữ liệu, vui lòng thử lại."}
        onRetry={() => void day.refetch()}
      />
    ) : (
      <div className="flex min-h-[60dvh] items-center justify-center">
        <Spinner size={36} stroke={4} color={Colors.violet400} />
      </div>
    );
  } else if (width > 0) {
    content = buildContent();
  }

  function buildContent() {
    if (!data) return null;
    const header = (
      <HeaderRow
        date={selectedDate}
        title={viewMode === "month" ? "Thống kê tháng" : undefined}
        viewMode={viewMode}
        onViewModeChanged={changeViewMode}
        large={isDesktop}
      />
    );
    const bottom = isWide ? 40 : BOTTOM_NAV_SPACE;

    if (viewMode === "month") {
      const wide = width >= WIDE_CONTENT_WIDTH;
      return (
        <div style={{ padding: wide ? `24px 28px ${bottom}` : `20px 20px ${bottom}` }}>
          {header}
          <div style={{ height: 16 }} />
          <MonthOverview
            month={monthCursor}
            selectedDate={selectedDate}
            onMonthChanged={setMonthCursor}
            onDaySelected={openDayFromMonth}
            onLockedTap={() => void showPaywall("history", router.push)}
          />
        </div>
      );
    }

    const weekSelector = (
      <WeekDaySelector selectedDate={selectedDate} onDateSelected={selectDate} isLocked={(d) => !!ent && !canViewDate(ent, d)} />
    );
    // Phần phụ thuộc dữ liệu ngày: mờ + khoá thao tác khi đang tải ngày mới
    // (data lúc đó vẫn là ngày cũ — tránh thêm/sửa món nhầm ngày).
    const dayBound = (child: React.ReactNode) => <DaySwitchFade switching={isSwitching}>{child}</DaySwitchFade>;

    const summaryCard = dayBound(
      <DailySummaryCard
        summary={data.summary}
        targets={data.targets}
        weightText={weightText}
        onWeightChange={setWeightText}
        savingWeight={savingWeight}
        onWeightSubmitted={(v) => void saveWeight(v, selectedDate)}
      />,
    );
    const suggestionButton = dayBound(<SuggestionButton onOpen={openSuggestions} />);
    const timeline = (columns: 1 | 2 = 1) =>
      dayBound(<MealTimeline meals={data.meals} columns={columns} onAddItem={openAdd} onEditItem={openEdit} />);

    // PC: tiêu đề trải hết bề ngang; cột trái cố định (chọn ngày, tổng quan, gợi ý)
    // | bên phải các bữa xếp lưới 2 cột.
    if (isDesktop) {
      // Cửa sổ hẹp (~1024px): cột trái thu lại, các bữa về 1 cột.
      const roomy = width - 64 - 400 - 28 >= MEAL_GRID_MIN_WIDTH;
      return (
        <div style={{ padding: `28px 32px ${bottom}` }}>
          {header}
          <div style={{ height: 20 }} />
          <div className="flex items-start">
            <div className="flex shrink-0 flex-col" style={{ width: roomy ? 400 : 360 }}>
              {weekSelector}
              <div style={{ height: 20 }} />
              {summaryCard}
              <div style={{ height: 16 }} />
              {dayBound(<SuggestionCard onOpen={openSuggestions} />)}
            </div>
            <span className="shrink-0" style={{ width: 28 }} />
            <div className="min-w-0 flex-1">
              <h2 className="font-baloo" style={SECTION_TITLE}>
                Bữa ăn trong ngày
              </h2>
              <div style={{ height: 12 }} />
              {timeline(roomy ? 2 : 1)}
            </div>
          </div>
        </div>
      );
    }

    // Màn rộng vừa (tablet): 2 cột — tổng quan trái | timeline phải.
    if (width >= WIDE_CONTENT_WIDTH) {
      return (
        <div className="flex items-start" style={{ padding: `24px 28px ${bottom}` }}>
          <div className="flex min-w-0 flex-col" style={{ flex: 5 }}>
            {header}
            <div style={{ height: 16 }} />
            {weekSelector}
            <div style={{ height: 20 }} />
            {summaryCard}
            <div style={{ height: 16 }} />
            {suggestionButton}
          </div>
          <span className="shrink-0" style={{ width: 32 }} />
          <div className="min-w-0" style={{ flex: 5 }}>
            {timeline()}
          </div>
        </div>
      );
    }

    return (
      <div style={{ padding: `20px 20px ${bottom}` }}>
        {header}
        <div style={{ height: 16 }} />
        {weekSelector}
        <div style={{ height: 20 }} />
        {summaryCard}
        <div style={{ height: 16 }} />
        {suggestionButton}
        <div style={{ height: 28 }} />
        {timeline()}
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-white" style={{ paddingTop: "env(safe-area-inset-top)" }}>
      <div ref={wrapRef}>{content}</div>
    </div>
  );
}
