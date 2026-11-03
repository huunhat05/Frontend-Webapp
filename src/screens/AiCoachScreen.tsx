"use client";

// Tab AI Coach — port lib/screens/main/ai_coach_screen.dart.
// Danh sách dùng flex-direction: column-reverse (như ListView reverse:true): cuộn native,
// vị trí cuộn tính từ đáy nên khi nạp thêm tin cũ ở đầu danh sách, màn hình không bị nhảy.

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Spinner } from "@/components/neu/Spinner";
import { PageHeader } from "@/components/nav/MainShell";
import { showPaywall } from "@/components/pro/Paywall";
import { CoachMenu, CoachTitle, EmptyState, ErrorBody, LimitCard, QuotaPill } from "@/components/coach/CoachParts";
import { InputBar } from "@/components/coach/CoachInputBar";
import { CoachMessageList } from "@/components/coach/CoachMessageList";
import { confirmClearHistory, copyReply } from "@/components/coach/coachActions";
import { useInnerHeight, useVvHeight, useVvTop } from "@/components/coach/useCoachViewport";
import { isPro as isProPlan, type CoachMessage } from "@/lib/api/models";
import { markQuotaExhausted, qk, queryClient, useEntitlements } from "@/lib/query";
import { useBreakpoint } from "@/lib/useBreakpoint";
import { useCoach } from "@/stores/coach";
import { useCoachDraft } from "@/stores/coachDraft";
import { Colors } from "@/lib/colors";

/** Chiều rộng vùng nội dung từ đó dùng bố cục PC (kWideContentWidth). */
const WIDE_CONTENT_WIDTH = 760;
/** Chiều cao thanh nav đáy mobile (BAR 58 + EXTRA 28 + DEPTH 6 + lề 10) — input nằm ngay trên. */
const NAV_HEIGHT = "calc(102px + env(safe-area-inset-bottom))";

export function AiCoachScreen() {
  const router = useRouter();
  const { isMobile, width: winW } = useBreakpoint();
  const ent = useEntitlements().data;
  const isPro = isProPlan(ent);

  const status = useCoach((s) => s.status);
  const error = useCoach((s) => s.error);
  const messages = useCoach((s) => s.messages);
  const loadingMore = useCoach((s) => s.loadingMore);
  const sending = useCoach((s) => s.sending);
  const remainingToday = useCoach((s) => s.remainingToday);
  const dailyLimit = useCoach((s) => s.dailyLimit);
  const historyLocked = useCoach((s) => s.historyLocked);
  const lastReply = useCoach((s) => s.lastReply);
  const limitReached = remainingToday <= 0;

  const [rootEl, setRootEl] = useState<HTMLDivElement | null>(null);
  const [contentW, setContentW] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState(() => useCoachDraft.getState().draft ?? "");
  const [focused, setFocused] = useState(false);

  const vvH = useVvHeight();
  const vvTop = useVvTop();
  const innerH = useInnerHeight();
  const keyboardOpen = isMobile && vvH > 0 && innerH - vvH > 150;

  // Mỗi lần vào tab: tải mới (giữ lịch sử cũ trên màn trong lúc chờ — không
  // xoá trắng + spinner mỗi lần chuyển tab), trừ khi đang chờ phản hồi AI.
  useEffect(() => {
    if (!useCoach.getState().sending) void useCoach.getState().refresh();
  }, []);

  // Đổi gói (Free → Pro...) thì tải lại quota + lịch sử.
  const plan = ent?.plan;
  const prevPlan = useRef<string | undefined>(undefined);
  useEffect(() => {
    const before = prevPlan.current;
    if (before && plan && before !== plan) void useCoach.getState().reloadAfterPlanChange();
    prevPlan.current = plan;
  }, [plan]);

  // Câu hỏi điền sẵn từ thẻ nhận xét ở Home (không tự gửi — mỗi tin tốn 1 lượt).
  useEffect(() => {
    const apply = (draft: string | null) => {
      if (!draft) return;
      setText(draft);
      useCoachDraft.getState().setDraft(null);
    };
    if (useCoachDraft.getState().draft) useCoachDraft.getState().setDraft(null); // đã nạp qua initializer
    return useCoachDraft.subscribe((s) => apply(s.draft));
  }, []);

  // Đo bề rộng vùng nội dung (sau khi trừ sidebar).
  useLayoutEffect(() => {
    if (!rootEl) return;
    const ro = new ResizeObserver(([e]) => setContentW(e.contentRect.width));
    ro.observe(rootEl);
    return () => ro.disconnect();
  }, [rootEl]);
  const wide = contentW >= WIDE_CONTENT_WIDTH;

  // Ô nhập tự co giãn 1–5 dòng.
  useLayoutEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 15 * 1.45 * 5)}px`;
  }, [text, status, limitReached]);

  const afterSend = useCallback(
    (limitExceeded: boolean) => {
      if (limitExceeded) {
        markQuotaExhausted("coach");
        void showPaywall("coachLimit", router.push);
      } else {
        queryClient.invalidateQueries({ queryKey: qk.entitlements });
      }
    },
    [router],
  );

  const send = async (raw?: string) => {
    const content = (raw ?? text).trim();
    if (!content) return;
    setText("");
    inputRef.current?.blur();
    // column-reverse: scrollTop 0 luôn là tin mới nhất.
    listRef.current?.scrollTo({ top: 0 });
    afterSend(await useCoach.getState().send(content));
  };

  const retry = async (m: CoachMessage) => afterSend(await useCoach.getState().retry(m));

  const copy = copyReply;
  const confirmClear = confirmClearHistory;

  const quota =
    status === "ready" ? (
      <QuotaPill
        remaining={remainingToday}
        limit={dailyLimit}
        onTap={isPro ? undefined : () => void showPaywall("coachLimit", router.push)}
      />
    ) : null;
  const menu = <CoachMenu onClear={() => void confirmClear()} />;

  // ── Chat ──────────────────────────────────────────────────────────────────
  const bubbleMax = (isUser: boolean) => Math.min(winW * (isUser ? 0.78 : 0.82), 600);

  const renderChat = () => {
    const bottom = limitReached ? (
      <LimitCard isPro={isPro} onUpgrade={() => void showPaywall("coachLimit", router.push)} />
    ) : (
      <InputBar
        inputRef={inputRef}
        text={text}
        setText={setText}
        focused={focused}
        setFocused={setFocused}
        sending={sending}
        onSend={() => void send()}
      />
    );

    if (messages.length === 0) {
      return (
        <>
          <EmptyState onPickPrompt={(p) => void send(p)} wide={wide} />
          {bottom}
        </>
      );
    }

    return (
      <>
        <CoachMessageList
          listRef={listRef}
          messages={messages}
          sending={sending}
          historyLocked={historyLocked}
          loadingMore={loadingMore}
          bubbleMax={bubbleMax}
          onRetry={(m) => void retry(m)}
          onCopy={(c) => void copy(c)}
          onUpgradeHistory={() => void showPaywall("coachHistory", router.push)}
        />
        {bottom}
      </>
    );
  };

  const chat = (
    <div className="mx-auto flex min-h-0 w-full flex-1 flex-col" style={{ maxWidth: 820 }}>
      {status === "loading" && (
        <div className="flex flex-1 items-center justify-center">
          <Spinner size={36} stroke={4} color={Colors.clayBottom} />
        </div>
      )}
      {status === "error" && (
        <ErrorBody message={error ?? "Không tải được lịch sử trò chuyện."} onRetry={() => void useCoach.getState().load()} />
      )}
      {status === "ready" && renderChat()}
    </div>
  );

  const liveRegion = (
    <div aria-live="polite" className="sr-only">
      {lastReply ? `AI Coach: ${lastReply}` : ""}
    </div>
  );

  if (winW === 0) {
    // chưa biết kích thước cửa sổ (SSR) — giữ chỗ để không nhấp nháy bố cục
    return <div ref={setRootEl} className="h-dvh" style={{ background: Colors.coachBg }} />;
  }

  if (wide) {
    return (
      <div ref={setRootEl} className="flex h-dvh flex-col" style={{ background: Colors.coachBg }}>
        <PageHeader
          title="AI Coach"
          subtitle="Hỏi về bữa ăn, mục tiêu và thói quen dinh dưỡng của bạn."
          className="pb-2 pl-8 pr-6 pt-7"
          actions={
            <div className="flex items-center">
              {quota}
              {menu}
            </div>
          }
        />
        {chat}
        {liveRegion}
      </div>
    );
  }

  // Kiểu điện thoại (AppBar trắng). Mobile: khung cố định theo visual viewport để input
  // nằm ngay trên thanh nav cong và theo bàn phím ảo; tablet hẹp: trong luồng, không có nav.
  return (
    <div
      ref={setRootEl}
      className={isMobile ? "fixed inset-x-0 flex flex-col" : "flex h-dvh flex-col"}
      style={
        isMobile
          ? {
              top: keyboardOpen ? vvTop : 0,
              height: keyboardOpen && vvH > 0 ? vvH : "100dvh",
              paddingBottom: keyboardOpen ? 0 : NAV_HEIGHT,
              background: Colors.coachBg,
            }
          : { background: Colors.coachBg }
      }
    >
      <header
        className="flex shrink-0 items-center bg-white"
        style={{ paddingTop: "env(safe-area-inset-top)", minHeight: 64, borderBottom: `1px solid ${Colors.lavenderBorder}`, paddingLeft: 16 }}
      >
        <div className="min-w-0 flex-1">
          <CoachTitle />
        </div>
        {quota}
        {menu}
        <span style={{ width: 4 }} />
      </header>
      {chat}
      {liveRegion}
    </div>
  );
}
