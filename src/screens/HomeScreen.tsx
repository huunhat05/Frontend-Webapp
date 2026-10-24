"use client";

// Tab Trang chủ — port lib/screens/main/home_screen.dart, thiết kế lại theo thứ bậc:
// "hôm nay mình thế nào & làm gì tiếp" (hero calo + macro → chụp/gợi ý) rồi mới tới
// nhiệm vụ → nhận xét AI Coach → chuỗi tuần / nước / cân nặng / tổng kết tuần → thành tích.
// Dữ liệu: GET /home (useHomeSummary) + /nutrition (hôm nay) + /nutrition/month (tháng này & trước).

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/icons/Icon";
import { NeuButton } from "@/components/neu";
import { AppLogo, BrandWordmark } from "@/components/brand/AppLogo";
import { BOTTOM_NAV_SPACE } from "@/components/nav/MainShell";
import { showSuggestionsSheet } from "@/components/nutrition/SuggestionsSheet";
import { ActionsArea } from "@/components/home/HomeActions";
import { HeroCard } from "@/components/home/HomeHero";
import {
  AchievementsSkeleton,
  ActionsSkeleton,
  GreetingSkeleton,
  HeroSkeleton,
  MissionsSkeleton,
  PillsSkeleton,
  QuickAddSkeleton,
  StreakWeekSkeleton,
  WeightSkeleton,
} from "@/components/home/HomeSkeleton";
import { StreakWeekCard, WeeklySummaryCard, WeightCard } from "@/components/home/HomeTrackers";
import { QuickAddCard } from "@/components/home/HomeQuickAdd";
import { QualityCard } from "@/components/home/HomeQuality";
import {
  buildDayMap,
  contextualGreeting,
  dayQuality,
  isWeeklySummaryDay,
  weekDots,
  weeklySummary,
  weightSeries,
} from "@/components/home/homeLogic";
import {
  Achievements,
  FAINT,
  Greeting,
  HS,
  InsightCard,
  MissionsCard,
  PointsPill,
  StreakPill,
} from "@/components/home/HomeParts";
import { ApiError } from "@/lib/api/client";
import type { HomeSummary } from "@/lib/api/models";
import { formatApiDate } from "@/lib/format";
import { qk, queryClient, useHomeSummary, useNutritionDay, useNutritionMonth, useProfile } from "@/lib/query";
import { Routes } from "@/lib/routes";
import { useBreakpoint } from "@/lib/useBreakpoint";
import { useCoachDraft } from "@/stores/coachDraft";

/** Chiều rộng vùng nội dung (sau khi trừ sidebar) từ đó chuyển layout 2 cột. */
const WIDE_CONTENT_WIDTH = 760;

/** Animation xuất hiện lần đầu + skeleton (CSS thuần). Tắt hẳn khi người dùng giảm chuyển động. */
const HOME_CSS = `
@keyframes home-in { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
@keyframes home-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.55; } }
.home-in { animation: home-in 360ms cubic-bezier(0.215, 0.61, 0.355, 1) both; }
.home-skel { background: #EAE6F2; animation: home-pulse 1.4s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) {
  .home-in, .home-skel { animation: none !important; }
  .home-t { transition: none !important; }
}
`;

/** Chỉ chạy animation xuất hiện ở lần vào trang đầu tiên của phiên (quay lại tab không chạy lại). */
let introPlayed = false;

export function HomeScreen() {
  const { isWide, isDesktop } = useBreakpoint();
  const home = useHomeSummary();
  // Đang tải lại (sau khi thêm món...) vẫn giữ dữ liệu cũ, không nhấp nháy.
  const summary = home.data;

  let content: React.ReactNode;
  if (!summary && home.isError) {
    const e = home.error;
    content = (
      <HomeError
        message={e instanceof ApiError ? e.friendlyMessage : "Không tải được dữ liệu, vui lòng thử lại."}
        onRetry={() => queryClient.invalidateQueries({ queryKey: qk.home })}
      />
    );
  } else {
    // Chưa có dữ liệu → skeleton cùng khung layout.
    content = <HomeContent summary={summary ?? null} isDesktop={isDesktop} />;
  }

  return (
    <div className="min-h-dvh bg-white">
      <style>{HOME_CSS}</style>
      {/* PC: thanh bên đã có logo, chuỗi / điểm chuyển xuống cạnh lời chào. */}
      {!isDesktop && <HomeAppBar streak={summary?.streak.current} points={summary?.points.total} />}
      {content}
      {/* Mobile: chừa chỗ cho thanh nav đáy. */}
      <div style={{ height: isWide ? 40 : BOTTOM_NAV_SPACE }} aria-hidden />
    </div>
  );
}

// ── App bar: nổi lên khi cuộn ngược (floating + snap) ───────────────────────

function HomeAppBar({ streak, points }: { streak?: number; points?: number }) {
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
      <div className="flex items-center" style={{ height: 60, padding: "0 16px" }}>
        {/* Logo + chữ thương hiệu như sidebar PC; cả cụm là một ảnh có tên "Snaf" cho trình đọc màn hình. */}
        <div role="img" aria-label="Snaf" className="flex min-w-0 items-center" style={{ gap: 8 }}>
          <span aria-hidden className="flex">
            <AppLogo size={32} />
          </span>
          <span aria-hidden className="flex items-center">
            <BrandWordmark size={26} />
          </span>
        </div>
        <span className="flex-1" />
        {streak == null || points == null ? (
          <PillsSkeleton />
        ) : (
          <>
            <StreakPill current={streak} />
            <span style={{ width: 8 }} />
            <PointsPill total={points} />
          </>
        )}
      </div>
    </header>
  );
}

// ── Nội dung ────────────────────────────────────────────────────────────────

/** Một khối của trang: xuất hiện lần lượt (trễ theo thứ tự) khi `play` bật. */
function Sec({ i, play, children }: { i: number; play: boolean; children: React.ReactNode }) {
  return (
    // empty:hidden — thẻ tự ẩn (vd Ghi nhanh khi backend cũ) thì không để lại khoảng gap trống trong cột.
    <div className={`empty:hidden ${play ? "home-in" : ""}`} style={play ? { animationDelay: `${i * 50}ms` } : undefined}>
      {children}
    </div>
  );
}

function HomeContent({ summary, isDesktop }: { summary: HomeSummary | null; isDesktop: boolean }) {
  const router = useRouter();
  const fullName = useProfile().data?.fullName ?? null;
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [intro] = useState(() => !introPlayed);
  const loaded = summary != null;

  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(el);
    setWidth(el.getBoundingClientRect().width);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (loaded) introPlayed = true;
  }, [loaded]);

  const setDraft = useCoachDraft((s) => s.setDraft);
  const insight = summary?.insight ?? null;
  const play = intro && loaded;
  const wide = !isDesktop && width >= WIDE_CONTENT_WIDTH;
  const ringSize = isDesktop ? 196 : 176;
  // Kéo thanh cuộn ngang tràn sát mép: bằng đúng padding ngang của layout (mobile 16, tablet 28).
  const bleed = wide ? 28 : 16;
  const openStats = () => router.push(Routes.mainStats);

  // Dữ liệu theo ngày cho chuỗi tuần / cân nặng / tổng kết tuần: tháng này + tháng trước là đủ
  // (tuần hiện tại, 14 ngày gần nhất và 30 ngày cân nặng không bao giờ lùi quá tháng trước; ngày tương lai không có dữ liệu).
  const [now] = useState(() => new Date());
  const prevMonthDate = useMemo(() => new Date(now.getFullYear(), now.getMonth() - 1, 1), [now]);
  const curMonth = useNutritionMonth(now);
  const prevMonth = useNutritionMonth(prevMonthDate);
  const todayDay = useNutritionDay(now);
  const dayMap = useMemo(() => buildDayMap(prevMonth.data, curMonth.data), [prevMonth.data, curMonth.data]);
  const monthsLoading = (curMonth.data == null && curMonth.isPending) || (prevMonth.data == null && prevMonth.isPending);
  const todayStr = summary?.date || formatApiDate(now);

  // Thứ tự xuất hiện: 0 lời chào → 1 hero → 2 hành động + dòng thời gian → 3 ghi nhanh / nhiệm vụ → 4 AI → 5 chuỗi tuần → 6 chất lượng → 7 cân nặng → 8 tổng kết tuần → 9 thành tích.
  const greeting = (large = false) => (
    <Sec i={0} play={play}>
      {summary ? (
        <Greeting
          fullName={fullName}
          sub={contextualGreeting({ hour: new Date().getHours(), today: summary.today, streak: summary.streak })}
          large={large}
        />
      ) : (
        <GreetingSkeleton large={large} />
      )}
    </Sec>
  );
  const hero = (
    <Sec i={1} play={play}>
      {summary ? <HeroCard today={summary.today} ringSize={ringSize} onOpen={openStats} /> : <HeroSkeleton ringSize={ringSize} />}
    </Sec>
  );
  const actions = (
    <Sec i={2} play={play}>
      {summary ? (
        <ActionsArea
          today={summary.today}
          // push giữ shell sống bên dưới — như MainShell.
          onCamera={() => router.push(`${Routes.mainCamera}?from=${Routes.mainHome}`)}
          onSuggest={() => void showSuggestionsSheet({ date: new Date(), navigate: router.push })}
          onOpenStats={openStats}
        />
      ) : (
        <ActionsSkeleton />
      )}
    </Sec>
  );
  const missions = (
    <Sec i={3} play={play}>
      {summary ? <MissionsCard missions={summary.missions} points={summary.points} /> : <MissionsSkeleton />}
    </Sec>
  );
  // Không giữ chỗ skeleton cho insight (có thể không có): các khối bên dưới đều là skeleton
  // và đổi sang dữ liệu thật cùng lúc, nên khối này chỉ fade-in mà không làm nhảy bố cục đã hiển thị.
  const insightCard =
    summary != null && insight ? (
      <Sec i={4} play={play}>
        <InsightCard
          insight={insight}
          onAsk={() => {
            // Điền sẵn câu hỏi vào ô chat — người dùng tự bấm gửi.
            setDraft(insight.coachPrompt);
            router.push(Routes.mainMessages);
          }}
        />
      </Sec>
    ) : null;
  const streakWeek = (
    <Sec i={5} play={play}>
      {summary ? (
        <StreakWeekCard streak={summary.streak} dots={weekDots(now, dayMap, summary.streak.loggedToday)} />
      ) : (
        <StreakWeekSkeleton />
      )}
    </Sec>
  );
  // Ghi nhanh món quen: tự ẩn khi backend chưa có endpoint; skeleton giữ chỗ khi đang tải.
  const quickAdd = (
    <Sec i={3} play={play}>
      {summary ? <QuickAddCard today={summary.today} date={now} /> : <QuickAddSkeleton />}
    </Sec>
  );
  const quality = (
    <Sec i={6} play={play}>
      {summary ? <QualityCard quality={dayQuality(todayDay.data?.meals)} onOpen={openStats} /> : <WeightSkeleton />}
    </Sec>
  );
  const weight = (
    <Sec i={7} play={play}>
      {summary ? (
        <WeightCard
          points={weightSeries(now, dayMap, todayDay.data?.weightKg ?? null)}
          loading={monthsLoading}
          weightLogged={summary.today.weightLogged}
          date={todayStr}
        />
      ) : (
        <WeightSkeleton />
      )}
    </Sec>
  );
  // Chỉ Chủ nhật / Thứ Hai và đủ dữ liệu; nằm cuối cụm theo dõi (dưới màn hình đầu) nên hiện muộn cũng không làm nhảy phần trên.
  const weeklyData =
    summary != null && !monthsLoading && isWeeklySummaryDay(now)
      ? weeklySummary(now, dayMap, summary.today.targets?.calories ?? null)
      : null;
  const weekly = weeklyData ? (
    <Sec i={8} play={play}>
      <WeeklySummaryCard data={weeklyData} onOpen={openStats} />
    </Sec>
  ) : null;
  const achievements = (wrap: boolean) => (
    <Sec i={9} play={play}>
      {summary ? (
        <Achievements items={summary.achievements} wrap={wrap} bleed={bleed} />
      ) : (
        <AchievementsSkeleton wrap={wrap} bleed={bleed} />
      )}
    </Sec>
  );
  // Cụm theo dõi dạng lưới cho tablet (2 cột) / PC (3 cột).
  // Cụm theo dõi dạng lưới: PC 3 cột; tablet tự chia theo bề ngang (mỗi thẻ ≥ 280px).
  const trackers = (cols: number | null) => (
    <div
      className="grid items-start"
      style={{ gridTemplateColumns: cols ? `repeat(${cols}, minmax(0, 1fr))` : "repeat(auto-fit, minmax(280px, 1fr))", gap: 24 }}
    >
      {quality}
      {streakWeek}
      {weight}
    </div>
  );

  let body: React.ReactNode;
  if (width === 0) {
    body = null;
  } else if (isDesktop) {
    // PC: lời chào lớn + chuỗi/điểm trên một dòng; cột trái hero + hành động (kèm dòng thời gian) + AI Coach,
    // cột phải ghi nhanh + nhiệm vụ + tổng kết tuần; hàng dưới: chất lượng / chuỗi tuần / cân nặng; cuối cùng huy hiệu.
    body = (
      <div style={{ padding: "28px 32px 0" }}>
        <div className="flex items-center">
          <div className="min-w-0 flex-1">{greeting(true)}</div>
          <span style={{ width: 16 }} />
          {summary ? (
            <>
              <StreakPill current={summary.streak.current} />
              <span style={{ width: 8 }} />
              <PointsPill total={summary.points.total} />
            </>
          ) : (
            <PillsSkeleton />
          )}
        </div>
        <div style={{ height: 24 }} />
        <div className="flex items-start">
          <div className="flex min-w-0 flex-col" style={{ flex: 6, gap: 24 }}>
            {hero}
            {actions}
            {insightCard}
          </div>
          <span style={{ width: 24 }} />
          <div className="flex min-w-0 flex-col" style={{ flex: 5, gap: 24 }}>
            {quickAdd}
            {missions}
            {weekly}
          </div>
        </div>
        <div style={{ height: 24 }} />
        {trackers(3)}
        <div style={{ height: 40 }} />
        {achievements(true)}
      </div>
    );
  } else if (wide) {
    // Màn rộng vừa (tablet): 2 cột (hero + hành động + ghi nhanh | nhiệm vụ + AI + tổng kết tuần), cụm theo dõi tự chia cột, thành tích trải ngang.
    body = (
      <div style={{ padding: "12px 28px 0" }}>
        {greeting()}
        <div style={{ height: 20 }} />
        <div className="flex items-start">
          <div className="flex min-w-0 flex-1 flex-col" style={{ gap: 24 }}>
            {hero}
            {actions}
            {quickAdd}
          </div>
          <span style={{ width: 24 }} />
          <div className="flex min-w-0 flex-1 flex-col" style={{ gap: 24 }}>
            {missions}
            {insightCard}
            {weekly}
          </div>
        </div>
        <div style={{ height: 24 }} />
        {trackers(null)}
        <div style={{ height: 24 }} />
        {achievements(false)}
      </div>
    );
  } else {
    // Mobile: một cột — hero, hành động chính và dòng thời gian nằm ngay màn đầu tiên.
    body = (
      <div className="flex flex-col" style={{ padding: "8px 16px 0", gap: 24 }}>
        {greeting()}
        {hero}
        {actions}
        {quickAdd}
        {quality}
        {missions}
        {insightCard}
        {streakWeek}
        {weight}
        {weekly}
        {achievements(false)}
      </div>
    );
  }

  return (
    <div
      ref={wrapRef}
      // Skeleton: báo trình đọc màn hình đang tải.
      aria-busy={!loaded}
      aria-live="polite"
    >
      {body}
    </div>
  );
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
