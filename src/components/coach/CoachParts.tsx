"use client";

// Widget con của màn AI Coach — port các widget private `_Xxx` trong ai_coach_screen.dart.

import { useEffect, useRef, useState } from "react";
import { Icon, type IconName } from "@/components/icons/Icon";
import { NeuButton } from "@/components/neu";
import { Spinner } from "@/components/neu/Spinner";
import type { CoachMessage } from "@/lib/api/models";
import { sameDay } from "@/lib/format";

export const C_INK = "#1F2937";
export const C_MUTED = "#6B7280";
/** Nền vùng chat — tím rất nhạt để thẻ trả lời trắng của AI nổi lên. */
export const C_BG = "#F7F5FB";
export const C_LINE = "#E6E0F0";
export const C_VIOLET = "#6233C4";
export const C_VIOLET_INK = "#5826A8";
export const C_ERROR = "#B91C1C";
/** Cùng gradient với nút clay tím — bong bóng người dùng và avatar AI. */
export const VIOLET_GRADIENT = "linear-gradient(to bottom, #8257E0, #6233C4)";

const pad = (n: number) => String(n).padStart(2, "0");
const hhmm = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

// ── Avatar / tiêu đề ────────────────────────────────────────────────────────

export function CoachAvatar({ size = 40 }: { size?: number }) {
  return (
    <span
      aria-hidden
      className="flex shrink-0 items-center justify-center"
      style={{
        width: size,
        height: size,
        borderRadius: 999,
        background: VIOLET_GRADIENT,
        border: `${size >= 64 ? 4 : 2}px solid #fff`,
        boxShadow: `0 ${size * 0.12}px ${size * 0.4}px rgba(98,51,196,0.28)`,
      }}
    >
      <Icon name="auto_awesome_rounded" size={size * 0.48} color="#fff" />
    </span>
  );
}

export function CoachTitle() {
  return (
    <div className="flex min-w-0 items-center">
      <CoachAvatar size={40} />
      <div className="min-w-0" style={{ marginLeft: 12 }}>
        <p className="font-baloo text-ink" style={{ fontSize: 18, fontWeight: 700, lineHeight: 1.1 }}>
          AI Coach
        </p>
        <p className="truncate font-inter" style={{ marginTop: 2, fontSize: 12.5, color: C_MUTED }}>
          Trợ lý dinh dưỡng AI
        </p>
      </div>
    </div>
  );
}

/** Số lượt hỏi còn lại hôm nay — bấm để mở paywall (gói Free). */
export function QuotaPill({ remaining, limit, onTap }: { remaining: number; limit: number; onTap?: () => void }) {
  const out = remaining <= 0;
  const low = remaining <= 2;
  const fg = out ? C_ERROR : low ? "#92650A" : C_VIOLET_INK;
  const bg = out ? "#FDECEC" : low ? "#FBF2DC" : "#F0EAFB";
  const inner = (
    <span
      className="inline-flex items-center"
      style={{ padding: "6px 10px", borderRadius: 20, background: bg, color: fg }}
    >
      <Icon name="bolt_rounded" size={16} color={fg} />
      <span className="font-inter" style={{ marginLeft: 3, fontSize: 13, fontWeight: 700, color: fg }}>
        {remaining}/{limit}
      </span>
    </span>
  );
  const label = `Còn ${remaining} trên ${limit} lượt hỏi hôm nay`;
  if (!onTap) {
    return (
      <span className="inline-flex items-center" style={{ minHeight: 44 }} role="img" aria-label={label} title="Lượt hỏi AI Coach hôm nay">
        {inner}
      </span>
    );
  }
  return (
    <button
      type="button"
      onClick={onTap}
      aria-label={label}
      title="Lượt hỏi AI Coach hôm nay"
      className="inline-flex items-center"
      style={{ minHeight: 44, borderRadius: 20, cursor: "pointer" }}
    >
      {inner}
    </button>
  );
}

// ── Trạng thái rỗng ─────────────────────────────────────────────────────────

const STARTER_PROMPTS = [
  "Hôm nay tôi ăn ổn không?",
  "Tối nay nên ăn gì?",
  "Tuần này tôi ăn uống thế nào?",
  "Làm sao để ăn đủ protein?",
];

const PROMPT_ICONS: IconName[] = ["fact_check_outlined", "dinner_dining_outlined", "insights_rounded", "egg_alt_outlined"];

export function EmptyState({ onPickPrompt, wide }: { onPickPrompt: (p: string) => void; wide: boolean }) {
  const card = (i: number) => (
    <PromptCard key={i} icon={PROMPT_ICONS[i % PROMPT_ICONS.length]} label={STARTER_PROMPTS[i]} onClick={() => onPickPrompt(STARTER_PROMPTS[i])} />
  );
  return (
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
      <div
        className="flex min-h-full items-center justify-center"
        style={{ padding: `${wide ? 28 : 24}px 20px 16px` }}
      >
        <div className="flex w-full flex-col items-center" style={{ maxWidth: 640 }}>
          <CoachAvatar size={wide ? 88 : 76} />
          <div style={{ height: wide ? 20 : 16 }} />
          <h2
            className="text-center font-baloo"
            style={{ fontSize: wide ? 26 : 22, fontWeight: 700, color: C_INK, lineHeight: 1.2 }}
          >
            Chào bạn! Mình là AI Coach
          </h2>
          <p className="text-center font-inter" style={{ marginTop: 6, fontSize: 14.5, color: C_MUTED, lineHeight: 1.45 }}>
            Hỏi mình về bữa ăn, mục tiêu và thói quen dinh dưỡng của bạn.
          </p>
          <div style={{ height: 24 }} />
          <p
            className="w-full font-inter"
            style={{ padding: "0 0 10px 4px", fontSize: 12, fontWeight: 700, letterSpacing: 0.8, color: "#8B83A0" }}
          >
            GỢI Ý CÂU HỎI
          </p>
          {wide ? (
            <div className="grid w-full grid-cols-2" style={{ gap: 12 }}>
              {STARTER_PROMPTS.map((_, i) => card(i))}
            </div>
          ) : (
            <div className="flex w-full flex-col" style={{ gap: 10 }}>
              {STARTER_PROMPTS.map((_, i) => card(i))}
            </div>
          )}
          <div style={{ height: 18 }} />
          <div className="flex items-center justify-center">
            <Icon name="info_outline_rounded" size={14} color="#9CA3AF" />
            <p className="text-center font-inter" style={{ marginLeft: 6, fontSize: 12, color: "#8B8F99" }}>
              AI có thể sai sót và không thay thế tư vấn y tế.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function PromptCard({ icon, label, onClick }: { icon: IconName; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center overflow-hidden bg-white text-left transition-colors hover:bg-[rgba(98,51,196,0.05)] active:bg-[rgba(98,51,196,0.1)]"
      style={{ minHeight: 60, padding: "10px 14px 10px 12px", borderRadius: 18, border: `1px solid ${C_LINE}`, cursor: "pointer" }}
    >
      <span
        className="flex shrink-0 items-center justify-center"
        style={{ width: 38, height: 38, borderRadius: 12, background: "#F0EAFB" }}
      >
        <Icon name={icon} size={20} color={C_VIOLET} />
      </span>
      <span
        className="min-w-0 flex-1 font-inter"
        style={{
          marginLeft: 12,
          fontSize: 14.5,
          fontWeight: 600,
          color: C_INK,
          lineHeight: 1.3,
          display: "-webkit-box",
          WebkitLineClamp: 2,
          WebkitBoxOrient: "vertical",
          overflow: "hidden",
        }}
      >
        {label}
      </span>
      <span style={{ marginLeft: 8, display: "flex" }}>
        <Icon name="arrow_forward_rounded" size={18} color="#A79FBA" />
      </span>
    </button>
  );
}

// ── Bong bóng tin nhắn ──────────────────────────────────────────────────────

export function DateSeparator({ date }: { date: Date }) {
  const now = new Date();
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const text = sameDay(date, now)
    ? "Hôm nay"
    : sameDay(date, yesterday)
      ? "Hôm qua"
      : `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
  return (
    <div className="flex justify-center" style={{ padding: "12px 0" }}>
      <span
        className="font-inter"
        style={{ padding: "4px 12px", borderRadius: 12, background: "#EDE8F5", fontSize: 12, fontWeight: 600, color: "#6B6480" }}
      >
        {text}
      </span>
    </div>
  );
}

const BULLET = /^\s*[-•*]\s+/;
const BODY: React.CSSProperties = { fontSize: 15, color: C_INK, lineHeight: 1.5 };

/**
 * Nội dung trả lời của AI: văn bản thuần, dòng bắt đầu bằng "- " / "• " / "* "
 * được vẽ thành gạch đầu dòng (không dùng thư viện markdown — Flutter cũng không).
 */
function RichReply({ text }: { text: string }) {
  const lines = text.trim().split("\n");
  const out: React.ReactNode[] = [];
  let gap = false;
  lines.forEach((raw, idx) => {
    const line = raw.trimEnd();
    if (line.trim() === "") {
      gap = true;
      return;
    }
    const mt = out.length > 0 ? (gap ? 10 : 4) : 0;
    gap = false;
    const m = line.match(BULLET);
    if (m) {
      out.push(
        <div key={idx} className="flex items-start" style={{ marginTop: mt }}>
          <span
            aria-hidden
            className="shrink-0"
            style={{ width: 6, height: 6, borderRadius: 999, background: "#8257E0", marginTop: 15 * 0.55, marginRight: 10, marginLeft: 2 }}
          />
          <span className="min-w-0 flex-1 font-inter" style={{ ...BODY, overflowWrap: "anywhere" }}>
            {line.slice(m[0].length)}
          </span>
        </div>,
      );
    } else {
      out.push(
        <p key={idx} className="font-inter" style={{ ...BODY, marginTop: mt, overflowWrap: "anywhere" }}>
          {line}
        </p>,
      );
    }
  });
  return <div>{out}</div>;
}

export function MessageBubble({
  message,
  maxW,
  onRetry,
  onCopy,
}: {
  message: CoachMessage;
  maxW: number;
  onRetry?: () => void;
  onCopy: () => void;
}) {
  const created = new Date(message.createdAt);
  if (message.role === "USER") {
    const failed = !!message.failed;
    return (
      <div className="flex flex-col items-end" style={{ padding: "6px 0" }}>
        <div
          className="font-inter"
          style={{
            ...BODY,
            maxWidth: maxW,
            padding: "11px 16px",
            background: failed ? "#FDECEC" : VIOLET_GRADIENT,
            border: failed ? "1px solid #F5B5B5" : undefined,
            color: failed ? C_INK : "#fff",
            borderRadius: "20px 20px 6px 20px",
            boxShadow: failed ? undefined : "0 4px 12px rgba(98,51,196,0.22)",
            whiteSpace: "pre-wrap",
            overflowWrap: "anywhere",
          }}
        >
          {message.content}
        </div>
        <div style={{ height: 4 }} />
        {failed ? (
          <button
            type="button"
            onClick={onRetry}
            className="flex items-center rounded-full transition-colors hover:bg-[rgba(185,28,28,0.06)]"
            style={{ minHeight: 44, margin: "-4px 0", padding: "0 8px", color: C_ERROR, cursor: "pointer" }}
          >
            <Icon name="refresh_rounded" size={16} />
            <span className="font-inter" style={{ marginLeft: 8, fontSize: 12.5, fontWeight: 700 }}>
              Gửi lỗi · Thử lại
            </span>
          </button>
        ) : (
          <span className="font-inter" style={{ paddingRight: 4, fontSize: 12, color: C_MUTED }}>
            {message.pending ? "Đang gửi..." : hhmm(created)}
          </span>
        )}
      </div>
    );
  }
  return (
    <div className="flex items-start" style={{ padding: "6px 0" }}>
      <CoachAvatar size={30} />
      <div className="min-w-0" style={{ marginLeft: 8 }}>
        <div
          style={{
            maxWidth: maxW - 38,
            padding: "12px 16px",
            background: "#fff",
            border: `1px solid ${C_LINE}`,
            borderRadius: "6px 20px 20px 20px",
            boxShadow: "0 4px 14px rgba(42,27,77,0.059)",
          }}
        >
          <RichReply text={message.content} />
        </div>
        <div className="flex items-center">
          <span className="font-inter" style={{ paddingLeft: 4, fontSize: 12, color: C_MUTED }}>
            AI Coach · {hhmm(created)}
          </span>
          <button
            type="button"
            onClick={onCopy}
            aria-label="Sao chép câu trả lời"
            title="Sao chép"
            className="flex items-center justify-center rounded-full transition-colors hover:bg-black/[0.04]"
            style={{ width: 44, height: 44, margin: "-4px 0 -4px 2px", cursor: "pointer", color: "#8B83A0" }}
          >
            <Icon name="content_copy_rounded" size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}

export function TypingIndicator() {
  return (
    <div className="flex items-start" style={{ padding: "6px 0" }} role="status" aria-label="AI Coach đang soạn câu trả lời">
      <style>{"@keyframes coach-typing{0%,100%{opacity:.7}50%{opacity:1}}"}</style>
      <CoachAvatar size={30} />
      <div
        className="flex items-center"
        style={{
          marginLeft: 8,
          padding: "14px 16px",
          background: "#fff",
          border: `1px solid ${C_LINE}`,
          borderRadius: "6px 20px 20px 20px",
        }}
      >
        <span aria-hidden className="flex items-center justify-between" style={{ width: 30, height: 10 }}>
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              style={{
                width: 7,
                height: 7,
                borderRadius: 999,
                background: "#8257E0",
                animation: `coach-typing 900ms linear infinite`,
                animationDelay: `${-180 * i}ms`,
              }}
            />
          ))}
        </span>
        <span className="font-inter" style={{ marginLeft: 10, fontSize: 13, color: C_MUTED }}>
          Đang soạn câu trả lời
        </span>
      </div>
    </div>
  );
}

// ── Thẻ hết lượt / lỗi / banner khoá lịch sử ───────────────────────────────

/** Thay ô nhập khi đã hết lượt hỏi hôm nay. */
export function LimitCard({ isPro, onUpgrade }: { isPro: boolean; onUpgrade: () => void }) {
  return (
    <div style={{ padding: "6px 12px 12px" }}>
      <div
        className="flex items-center bg-white"
        style={{ padding: "14px 14px 14px 16px", borderRadius: 22, border: `1px solid ${C_LINE}` }}
      >
        <span
          className="flex shrink-0 items-center justify-center"
          style={{ width: 40, height: 40, borderRadius: 12, background: "#FDECEC" }}
        >
          <Icon name="hourglass_bottom_rounded" size={20} color={C_ERROR} />
        </span>
        <div className="min-w-0 flex-1" style={{ marginLeft: 12 }}>
          <p className="font-inter" style={{ fontSize: 14, fontWeight: 700, color: C_INK }}>
            Đã hết lượt hỏi hôm nay
          </p>
          <p className="font-inter" style={{ marginTop: 2, fontSize: 12.5, color: C_MUTED }}>
            {isPro ? "Lượt hỏi sẽ được làm mới vào ngày mai." : "Nâng cấp Pro để hỏi thêm ngay."}
          </p>
        </div>
        {!isPro && (
          <div className="shrink-0" style={{ marginLeft: 10 }}>
            <NeuButton tone="violet" width={104} height={44} depth={4} paddingX={10} onClick={onUpgrade}>
              <span className="font-baloo" style={{ fontSize: 15, fontWeight: 700 }}>
                Nâng cấp
              </span>
            </NeuButton>
          </div>
        )}
      </div>
    </div>
  );
}

export function ErrorBody({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="flex flex-1 items-center justify-center" style={{ padding: 24 }}>
      <div className="flex flex-col items-center">
        <Icon name="cloud_off_rounded" size={40} color="#9CA3AF" />
        <p className="text-center font-inter" style={{ marginTop: 12, fontSize: 14, color: C_MUTED }}>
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
    </div>
  );
}

/** Đầu lịch sử chat khi gói Free không xem được tin cũ hơn. */
export function HistoryLockedBanner({ onUpgrade }: { onUpgrade: () => void }) {
  return (
    <div className="flex justify-center" style={{ padding: "14px 0" }}>
      <button
        type="button"
        onClick={onUpgrade}
        className="flex items-center transition-colors hover:bg-[#E9DFFA]"
        style={{ minHeight: 44, padding: "10px 14px", borderRadius: 16, background: "#F0EAFB", cursor: "pointer", textAlign: "left" }}
      >
        <Icon name="lock_clock_rounded" size={16} color={C_VIOLET} />
        <span className="font-inter" style={{ marginLeft: 8, fontSize: 13, color: C_MUTED }}>
          Tin nhắn cũ hơn đã được ẩn.{" "}
          <span style={{ fontWeight: 700, color: C_VIOLET }}>Xem với Pro</span>
        </span>
      </button>
    </div>
  );
}

export function LoadMoreSpinner() {
  return (
    <div className="flex justify-center" style={{ padding: "16px 0" }}>
      <Spinner size={20} stroke={2} color={C_VIOLET} />
    </div>
  );
}

// ── Menu tuỳ chọn (PopupMenuButton) ─────────────────────────────────────────

export function CoachMenu({ onClear }: { onClear: () => void }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const itemRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    itemRef.current?.focus();
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={wrap} className="relative">
      <button
        type="button"
        aria-label="Tuỳ chọn"
        title="Tuỳ chọn"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex items-center justify-center rounded-full transition-colors hover:bg-black/[0.05]"
        style={{ width: 48, height: 48, color: C_INK, cursor: "pointer" }}
      >
        <Icon name="more_vert_rounded" size={24} />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 z-50 bg-white"
          style={{
            top: "100%",
            minWidth: 112,
            padding: "8px 0",
            borderRadius: 16,
            boxShadow: "0 5px 5px -3px rgba(0,0,0,0.2), 0 8px 10px 1px rgba(0,0,0,0.14), 0 3px 14px 2px rgba(0,0,0,0.12)",
          }}
        >
          <button
            ref={itemRef}
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onClear();
            }}
            className="flex w-full items-center whitespace-nowrap transition-colors hover:bg-black/[0.05]"
            style={{ minHeight: 48, padding: "0 16px", cursor: "pointer" }}
          >
            <Icon name="delete_outline_rounded" size={20} color={C_ERROR} />
            <span className="font-inter" style={{ marginLeft: 10, fontSize: 14, color: C_INK }}>
              Xoá lịch sử trò chuyện
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
