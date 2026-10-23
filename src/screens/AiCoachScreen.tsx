"use client";

// Tab AI Coach — port lib/screens/main/ai_coach_screen.dart.
// Danh sách dùng flex-direction: column-reverse (như ListView reverse:true): cuộn native,
// vị trí cuộn tính từ đáy nên khi nạp thêm tin cũ ở đầu danh sách, màn hình không bị nhảy.

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/icons/Icon";
import { NeuButton, NeuIconButton } from "@/components/neu";
import { Spinner } from "@/components/neu/Spinner";
import { PageHeader } from "@/components/nav/MainShell";
import { NeuDialogShell, TextButton } from "@/components/overlay/NeuDialogShell";
import { showDialog } from "@/components/overlay/overlay";
import { showPaywall } from "@/components/pro/Paywall";
import { toast } from "@/components/Toast";
import {
  C_BG,
  C_INK,
  C_LINE,
  C_VIOLET,
  CoachMenu,
  CoachTitle,
  DateSeparator,
  EmptyState,
  ErrorBody,
  HistoryLockedBanner,
  LimitCard,
  LoadMoreSpinner,
  MessageBubble,
  QuotaPill,
  TypingIndicator,
} from "@/components/coach/CoachParts";
import { errorMessage } from "@/lib/api/client";
import { isPro as isProPlan, type CoachMessage } from "@/lib/api/models";
import { markQuotaExhausted, qk, queryClient, useEntitlements } from "@/lib/query";
import { sameDay } from "@/lib/format";
import { NeuTones } from "@/lib/neu";
import { useBreakpoint } from "@/lib/useBreakpoint";
import { useCoach } from "@/stores/coach";
import { useCoachDraft } from "@/stores/coachDraft";

/** Chiều rộng vùng nội dung từ đó dùng bố cục PC (kWideContentWidth). */
const WIDE_CONTENT_WIDTH = 760;
/** Chiều cao thanh nav đáy mobile (BAR 58 + EXTRA 28 + DEPTH 6 + lề 10) — input nằm ngay trên. */
const NAV_HEIGHT = "calc(102px + env(safe-area-inset-bottom))";

// ── Visual viewport (bàn phím ảo) ───────────────────────────────────────────

function subscribeVv(cb: () => void) {
  const vv = window.visualViewport;
  vv?.addEventListener("resize", cb);
  vv?.addEventListener("scroll", cb);
  window.addEventListener("resize", cb);
  return () => {
    vv?.removeEventListener("resize", cb);
    vv?.removeEventListener("scroll", cb);
    window.removeEventListener("resize", cb);
  };
}
const useVvHeight = () => useSyncExternalStore(subscribeVv, () => Math.round(window.visualViewport?.height ?? window.innerHeight), () => 0);
const useVvTop = () => useSyncExternalStore(subscribeVv, () => Math.round(window.visualViewport?.offsetTop ?? 0), () => 0);
const useInnerHeight = () => useSyncExternalStore(subscribeVv, () => window.innerHeight, () => 0);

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

  const copy = async (content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      toast.success("Đã sao chép câu trả lời");
    } catch {
      toast.error("Có lỗi xảy ra, vui lòng thử lại.");
    }
  };

  const confirmClear = async () => {
    const confirmed = await showDialog<boolean>((close) => (
      <NeuDialogShell
        icon="delete_outline_rounded"
        iconTone={NeuTones.errorSoft}
        iconColor="#EF4444"
        title="Xoá lịch sử trò chuyện?"
        message="Toàn bộ tin nhắn với AI Coach sẽ bị xoá vĩnh viễn."
        actions={
          <>
            <NeuButton tone="error" height={48} onClick={() => close(true)}>
              <span className="font-baloo" style={{ fontSize: 16, fontWeight: 700 }}>
                Xoá
              </span>
            </NeuButton>
            <div style={{ height: 4 }} />
            <TextButton className="w-full" color="#6B7280" onClick={() => close(false)}>
              Huỷ
            </TextButton>
          </>
        }
      />
    ));
    if (confirmed !== true) return;
    try {
      await useCoach.getState().clearHistory();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const onListScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    // column-reverse: scrollTop ≤ 0; đầu danh sách (tin CŨ nhất) khi |scrollTop| → max.
    if (el.scrollHeight - el.clientHeight + el.scrollTop <= 80) void useCoach.getState().loadMore();
  };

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

    const reversed = [...messages].reverse();
    return (
      <>
        <div
          ref={listRef}
          role="log"
          aria-live="off"
          aria-label="Cuộc trò chuyện với AI Coach"
          onScroll={onListScroll}
          className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto overscroll-contain"
          style={{ padding: "16px 16px 8px" }}
        >
          {sending && (
            <div className="shrink-0">
              <TypingIndicator />
            </div>
          )}
          {reversed.map((m, idx) => {
            // Mốc ngày phía trên tin đầu tiên của mỗi ngày (tin kế tiếp là tin CŨ hơn).
            const older = reversed[idx + 1];
            const created = new Date(m.createdAt);
            const showDate = !older || !sameDay(new Date(older.createdAt), created);
            return (
              <div key={m.id} className="shrink-0">
                {showDate && <DateSeparator date={created} />}
                <MessageBubble
                  message={m}
                  maxW={bubbleMax(m.role === "USER")}
                  onRetry={m.failed ? () => void retry(m) : undefined}
                  onCopy={() => void copy(m.content)}
                />
              </div>
            );
          })}
          {historyLocked ? (
            <div className="shrink-0">
              <HistoryLockedBanner onUpgrade={() => void showPaywall("coachHistory", router.push)} />
            </div>
          ) : (
            loadingMore && (
              <div className="shrink-0">
                <LoadMoreSpinner />
              </div>
            )
          )}
        </div>
        {bottom}
      </>
    );
  };

  const chat = (
    <div className="mx-auto flex min-h-0 w-full flex-1 flex-col" style={{ maxWidth: 820 }}>
      {status === "loading" && (
        <div className="flex flex-1 items-center justify-center">
          <Spinner size={36} stroke={4} color={C_VIOLET} />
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
    return <div ref={setRootEl} className="h-dvh" style={{ background: C_BG }} />;
  }

  if (wide) {
    return (
      <div ref={setRootEl} className="flex h-dvh flex-col" style={{ background: C_BG }}>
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
              background: C_BG,
            }
          : { background: C_BG }
      }
    >
      <header
        className="flex shrink-0 items-center bg-white"
        style={{ paddingTop: "env(safe-area-inset-top)", minHeight: 64, borderBottom: `1px solid ${C_LINE}`, paddingLeft: 16 }}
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

// ── Ô nhập ──────────────────────────────────────────────────────────────────

function InputBar({
  inputRef,
  text,
  setText,
  focused,
  setFocused,
  sending,
  onSend,
}: {
  inputRef: React.RefObject<HTMLTextAreaElement | null>;
  text: string;
  setText: (v: string) => void;
  focused: boolean;
  setFocused: (v: boolean) => void;
  sending: boolean;
  onSend: () => void;
}) {
  const enabled = !sending;
  const canSend = enabled && text.trim().length > 0;
  return (
    <div style={{ padding: "6px 12px 12px" }}>
      <div
        className="flex items-end bg-white"
        style={{
          padding: "4px 5px 5px 18px",
          borderRadius: 28,
          border: `${focused ? 1.6 : 1.2}px solid ${focused ? "#A78BFA" : C_LINE}`,
          boxShadow: `0 6px 18px rgba(98,51,196,${focused ? 0.14 : 0.08})`,
          transition: "border-color 160ms ease, box-shadow 160ms ease",
        }}
      >
        <div className="min-w-0 flex-1" style={{ paddingBottom: 9 }}>
          <textarea
            ref={inputRef}
            value={text}
            rows={1}
            maxLength={1000}
            disabled={!enabled}
            enterKeyHint="send"
            aria-label="Nhập câu hỏi cho AI Coach"
            placeholder={sending ? "AI Coach đang trả lời..." : "Hỏi AI Coach về bữa ăn..."}
            onChange={(e) => setText(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                if (canSend) onSend();
              }
            }}
            className="block w-full resize-none bg-transparent font-inter outline-none placeholder:text-[#9CA3AF]"
            style={{ fontSize: 15, lineHeight: 1.45, color: C_INK, caretColor: C_VIOLET, padding: 0, border: 0 }}
          />
        </div>
        <span style={{ width: 8 }} />
        <NeuIconButton label="Gửi" size={44} depth={3} tone="violet" onClick={canSend ? onSend : undefined}>
          <Icon name="arrow_upward_rounded" size={22} />
        </NeuIconButton>
      </div>
    </div>
  );
}
