"use client";

// Danh sách tin nhắn AI Coach. Dùng flex-direction: column-reverse (như ListView reverse:true):
// scrollTop 0 luôn là tin mới nhất, nạp thêm tin cũ ở đầu danh sách không làm màn hình nhảy.

import type { RefObject } from "react";
import type { CoachMessage } from "@/lib/api/models";
import { sameDay } from "@/lib/format";
import { useCoach } from "@/stores/coach";
import { DateSeparator, MessageBubble, TypingIndicator } from "./CoachMessages";
import { HistoryLockedBanner, LoadMoreSpinner } from "./CoachNotices";

export function CoachMessageList({
  listRef,
  messages,
  sending,
  historyLocked,
  loadingMore,
  bubbleMax,
  onRetry,
  onCopy,
  onUpgradeHistory,
}: {
  listRef: RefObject<HTMLDivElement | null>;
  messages: CoachMessage[];
  sending: boolean;
  historyLocked: boolean;
  loadingMore: boolean;
  bubbleMax: (isUser: boolean) => number;
  onRetry: (m: CoachMessage) => void;
  onCopy: (content: string) => void;
  onUpgradeHistory: () => void;
}) {
  const onListScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    // column-reverse: scrollTop ≤ 0; đầu danh sách (tin CŨ nhất) khi |scrollTop| → max.
    if (el.scrollHeight - el.clientHeight + el.scrollTop <= 80) void useCoach.getState().loadMore();
  };

  const reversed = [...messages].reverse();
  return (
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
                onRetry={m.failed ? () => onRetry(m) : undefined}
                onCopy={() => onCopy(m.content)}
              />
            </div>
          );
        })}
        {historyLocked ? (
          <div className="shrink-0">
            <HistoryLockedBanner onUpgrade={() => onUpgradeHistory()} />
          </div>
        ) : (
          loadingMore && (
            <div className="shrink-0">
              <LoadMoreSpinner />
            </div>
          )
        )}
      </div>
  );
}
