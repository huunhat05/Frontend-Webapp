"use client";

// Tab Trang chủ — port lib/screens/main/home_screen.dart.
// "Hôm nay làm gì & giữ động lực": tóm tắt calo → bữa tiếp theo → chuỗi/điểm →
// nhiệm vụ → nhận xét AI Coach → thành tích. Dữ liệu: GET /home (useHomeSummary).

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/icons/Icon";
import { NeuButton } from "@/components/neu";
import { Spinner } from "@/components/neu/Spinner";
import { BOTTOM_NAV_SPACE } from "@/components/nav/MainShell";
import { showSuggestionsSheet } from "@/components/nutrition/SuggestionsSheet";
import {
  Achievements,
  FAINT,
  Greeting,
  HS,
  InsightCard,
  MissionsCard,
  NextMealCard,
  PointsPill,
  StreakPill,
  StreakPointsRow,
  TodayStrip,
} from "@/components/home/HomeParts";
import { ApiError } from "@/lib/api/client";
import type { HomeSummary } from "@/lib/api/models";
import { qk, queryClient, useHomeSummary, useProfile } from "@/lib/query";
import { Routes } from "@/lib/routes";
import { useBreakpoint } from "@/lib/useBreakpoint";
import { useCoachDraft } from "@/stores/coachDraft";

/** Chiều rộng vùng nội dung (sau khi trừ sidebar) từ đó chuyển layout 2 cột. */
const WIDE_CONTENT_WIDTH = 760;

export function HomeScreen() {
  const { isWide, isDesktop } = useBreakpoint();
  const home = useHomeSummary();
  // Đang tải lại (sau khi thêm món...) vẫn giữ dữ liệu cũ, không nhấp nháy.
  const summary = home.data;

  let content: React.ReactNode;
  if (summary) {
    content = <HomeContent summary={summary} isDesktop={isDesktop} />;
  } else if (home.isError) {
    const e = home.error;
    content = (
      <HomeError
        message={e instanceof ApiError ? e.friendlyMessage : "Không tải được dữ liệu, vui lòng thử lại."}
        onRetry={() => queryClient.invalidateQueries({ queryKey: qk.home })}
      />
    );
  } else {
    content = (
      <div className="flex justify-center" style={{ paddingTop: 120 }}>
        <Spinner size={36} stroke={4} color="#A78BFA" />
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-white">
      {/* PC: thanh bên đã có logo, chuỗi / điểm chuyển xuống cạnh lời chào. */}
      {!isDesktop && <HomeAppBar streak={summary?.streak.current ?? 0} points={summary?.points.total ?? 0} />}
      {content}
      {/* Mobile: chừa chỗ cho thanh nav đáy. */}
      <div style={{ height: isWide ? 40 : BOTTOM_NAV_SPACE }} aria-hidden />
    </div>
  );
}

// ── App bar: nổi lên khi cuộn ngược (floating + snap) ───────────────────────

function HomeAppBar({ streak, points }: { streak: number; points: number }) {
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const last = useRef(0);

  useEffect(() => {
    last.current = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const dy = y - last.current;
      setScrolled(y > 0);
      if (y <= 64) setHidden(false);
      else if (dy > 6) setHidden(true);
      else if (dy < -6) setHidden(false);
      if (Math.abs(dy) > 6) last.current = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className="sticky top-0 z-30 bg-white"
      style={{
        paddingTop: "env(safe-area-inset-top)",
        boxShadow: scrolled ? "0 2px 4px rgba(0,0,0,0.08)" : "none",
        transform: hidden ? "translateY(-100%)" : "translateY(0)",
        transition: "transform 200ms ease, box-shadow 150ms ease",
      }}
    >
      <div className="flex items-center" style={{ height: 64, padding: "0 18px" }}>
        <span className="font-baloo-bhai" style={HS.appBarTitle}>
          Snaf
        </span>
        <span className="flex-1" />
        <StreakPill current={streak} />
        <span style={{ width: 6 }} />
        <PointsPill total={points} />
      </div>
    </header>
  );
}

// ── Nội dung ────────────────────────────────────────────────────────────────

function HomeContent({ summary, isDesktop }: { summary: HomeSummary; isDesktop: boolean }) {
  const router = useRouter();
  const fullName = useProfile().data?.fullName ?? null;
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(el);
    setWidth(el.getBoundingClientRect().width);
    return () => ro.disconnect();
  }, []);

  const insight = summary.insight;
  const setDraft = useCoachDraft((s) => s.setDraft);

  const greeting = <Greeting fullName={fullName} streak={summary.streak} />;
  const today = <TodayStrip today={summary.today} onOpen={() => router.push(Routes.mainStats)} />;
  const nextMeal = (
    <NextMealCard
      today={summary.today}
      // push giữ shell sống bên dưới — như MainShell.
      onCamera={() => router.push(`${Routes.mainCamera}?from=${Routes.mainHome}`)}
      onSuggest={() => void showSuggestionsSheet({ date: new Date(), navigate: router.push })}
    />
  );
  const streakPoints = <StreakPointsRow streak={summary.streak} points={summary.points} />;
  const missions = <MissionsCard missions={summary.missions} points={summary.points} />;
  const insightCard = insight ? (
    <InsightCard
      insight={insight}
      onAsk={() => {
        // Điền sẵn câu hỏi vào ô chat — người dùng tự bấm gửi.
        setDraft(insight.coachPrompt);
        router.push(Routes.mainMessages);
      }}
    />
  ) : null;

  let body: React.ReactNode;
  if (width === 0) {
    body = null;
  } else if (isDesktop) {
    // PC: lời chào lớn + chuỗi/điểm trên một dòng; cột trái việc cần làm, cột phải
    // nhiệm vụ; huy hiệu xếp lưới.
    body = (
      <div style={{ padding: "28px 32px 0" }}>
        <div className="flex items-center">
          <div className="min-w-0 flex-1">
            <Greeting fullName={fullName} streak={summary.streak} large />
          </div>
          <span style={{ width: 16 }} />
          <StreakPill current={summary.streak.current} />
          <span style={{ width: 8 }} />
          <PointsPill total={summary.points.total} />
        </div>
        <div style={{ height: 24 }} />
        <div className="flex items-start">
          <div className="flex min-w-0 flex-col" style={{ flex: 6, gap: 16 }}>
            {today}
            {nextMeal}
            {streakPoints}
            {insightCard}
          </div>
          <span style={{ width: 28 }} />
          <div className="min-w-0" style={{ flex: 5 }}>
            {missions}
          </div>
        </div>
        <div style={{ height: 28 }} />
        <Achievements items={summary.achievements} wrap />
      </div>
    );
  } else if (width >= WIDE_CONTENT_WIDTH) {
    // Màn rộng vừa (tablet): 2 cột, thành tích trải ngang bên dưới.
    body = (
      <div style={{ padding: "12px 28px 0" }}>
        {greeting}
        <div style={{ height: 18 }} />
        <div className="flex items-start">
          <div className="flex min-w-0 flex-1 flex-col" style={{ gap: 16 }}>
            {today}
            {nextMeal}
            {streakPoints}
          </div>
          <span style={{ width: 28 }} />
          <div className="flex min-w-0 flex-1 flex-col" style={{ gap: 16 }}>
            {missions}
            {insightCard}
          </div>
        </div>
        <div style={{ height: 24 }} />
        <Achievements items={summary.achievements} bleed={28} />
      </div>
    );
  } else {
    body = (
      <div className="flex flex-col" style={{ padding: "6px 18px 0", gap: 14 }}>
        {greeting}
        {today}
        {nextMeal}
        {streakPoints}
        {missions}
        {insightCard}
        <div style={{ height: 8 }} />
        <Achievements items={summary.achievements} />
      </div>
    );
  }

  return <div ref={wrapRef}>{body}</div>;
}

// ── Lỗi tải dữ liệu ─────────────────────────────────────────────────────────

function HomeError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center" style={{ padding: "90px 24px 0" }}>
      <Icon name="cloud_off_rounded" size={40} color={FAINT} />
      <p className="text-center font-inter" style={{ ...HS.body, marginTop: 12 }}>
        {message}
      </p>
      <div style={{ marginTop: 16 }}>
        <NeuButton tone="violetPink" width={160} height={46} onClick={onRetry}>
          <span className="font-baloo" style={{ fontSize: 16, fontWeight: 700 }}>
            Thử lại
          </span>
        </NeuButton>
      </div>
    </div>
  );
}
