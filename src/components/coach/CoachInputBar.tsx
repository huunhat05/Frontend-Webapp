"use client";

// Ô nhập của màn AI Coach.

import { Icon } from "@/components/icons/Icon";
import { NeuIconButton } from "@/components/neu";
import { Colors } from "@/lib/colors";

export function InputBar({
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
          border: `${focused ? 1.6 : 1.2}px solid ${focused ? Colors.violet400 : Colors.lavenderBorder}`,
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
            className="block w-full resize-none bg-transparent font-inter outline-none placeholder:text-hint"
            style={{ fontSize: 15, lineHeight: 1.45, color: Colors.inkSoft, caretColor: Colors.clayBottom, padding: 0, border: 0 }}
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
