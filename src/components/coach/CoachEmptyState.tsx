"use client";

// Trạng thái rỗng của AI Coach: lời chào + câu hỏi gợi ý.

import { Icon, type IconName } from "@/components/icons/Icon";
import { Colors } from "@/lib/colors";
import { CoachAvatar } from "./CoachHeader";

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
            style={{ fontSize: wide ? 26 : 22, fontWeight: 700, color: Colors.inkSoft, lineHeight: 1.2 }}
          >
            Chào bạn! Mình là AI Coach
          </h2>
          <p className="text-center font-inter" style={{ marginTop: 6, fontSize: 14.5, color: Colors.ink2, lineHeight: 1.45 }}>
            Hỏi mình về bữa ăn, mục tiêu và thói quen dinh dưỡng của bạn.
          </p>
          <div style={{ height: 24 }} />
          <p
            className="w-full font-inter"
            style={{ padding: "0 0 10px 4px", fontSize: 12, fontWeight: 700, letterSpacing: 0.8, color: Colors.lavenderSubtle }}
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
            <Icon name="info_outline_rounded" size={14} color={Colors.hint} />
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
      style={{ minHeight: 60, padding: "10px 14px 10px 12px", borderRadius: 18, border: `1px solid ${Colors.lavenderBorder}`, cursor: "pointer" }}
    >
      <span
        className="flex shrink-0 items-center justify-center"
        style={{ width: 38, height: 38, borderRadius: 12, background: Colors.violetTint }}
      >
        <Icon name={icon} size={20} color={Colors.clayBottom} />
      </span>
      <span
        className="min-w-0 flex-1 font-inter"
        style={{
          marginLeft: 12,
          fontSize: 14.5,
          fontWeight: 600,
          color: Colors.inkSoft,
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
