"use client";

// Bong bóng tin nhắn, mốc ngày và chỉ báo đang soạn của AI Coach.

import { Icon } from "@/components/icons/Icon";
import type { CoachMessage } from "@/lib/api/models";
import { sameDay } from "@/lib/format";
import { Colors } from "@/lib/colors";
import { CoachAvatar, VIOLET_GRADIENT } from "./CoachHeader";

const pad = (n: number) => String(n).padStart(2, "0");
const hhmm = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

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
        style={{ padding: "4px 12px", borderRadius: 12, background: "#EDE8F5", fontSize: 12, fontWeight: 600, color: Colors.plumMuted }}
      >
        {text}
      </span>
    </div>
  );
}

const BULLET = /^\s*[-•*]\s+/;
const BODY: React.CSSProperties = { fontSize: 15, color: Colors.inkSoft, lineHeight: 1.5 };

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
            style={{ width: 6, height: 6, borderRadius: 999, background: Colors.clayTop, marginTop: 15 * 0.55, marginRight: 10, marginLeft: 2 }}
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
            background: failed ? Colors.errorTint : VIOLET_GRADIENT,
            border: failed ? "1px solid #F5B5B5" : undefined,
            color: failed ? Colors.inkSoft : Colors.white,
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
            style={{ minHeight: 44, margin: "-4px 0", padding: "0 8px", color: Colors.danger, cursor: "pointer" }}
          >
            <Icon name="refresh_rounded" size={16} />
            <span className="font-inter" style={{ marginLeft: 8, fontSize: 12.5, fontWeight: 700 }}>
              Gửi lỗi · Thử lại
            </span>
          </button>
        ) : (
          <span className="font-inter" style={{ paddingRight: 4, fontSize: 12, color: Colors.ink2 }}>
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
            background: Colors.white,
            border: `1px solid ${Colors.lavenderBorder}`,
            borderRadius: "6px 20px 20px 20px",
            boxShadow: "0 4px 14px rgba(42,27,77,0.059)",
          }}
        >
          <RichReply text={message.content} />
        </div>
        <div className="flex items-center">
          <span className="font-inter" style={{ paddingLeft: 4, fontSize: 12, color: Colors.ink2 }}>
            AI Coach · {hhmm(created)}
          </span>
          <button
            type="button"
            onClick={onCopy}
            aria-label="Sao chép câu trả lời"
            title="Sao chép"
            className="flex items-center justify-center rounded-full transition-colors hover:bg-black/[0.04]"
            style={{ width: 44, height: 44, margin: "-4px 0 -4px 2px", cursor: "pointer", color: Colors.lavenderSubtle }}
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
          background: Colors.white,
          border: `1px solid ${Colors.lavenderBorder}`,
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
                background: Colors.clayTop,
                animation: `coach-typing 900ms linear infinite`,
                animationDelay: `${-180 * i}ms`,
              }}
            />
          ))}
        </span>
        <span className="font-inter" style={{ marginLeft: 10, fontSize: 13, color: Colors.ink2 }}>
          Đang soạn câu trả lời
        </span>
      </div>
    </div>
  );
}
