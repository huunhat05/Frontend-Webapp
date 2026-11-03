"use client";

// Nhận xét từ AI Coach.

import { Icon, type IconName } from "@/components/icons/Icon";
import { NeuCard } from "@/components/neu";
import { NeuTones, withAlpha } from "@/lib/neu";
import type { HomeSummary } from "@/lib/api/models";
import { Colors } from "@/lib/colors";
import { HS } from "./homeStyles";

type Insight = NonNullable<HomeSummary["insight"]>;

export function InsightCard({ insight, onAsk }: { insight: Insight; onAsk: () => void }) {
  const [icon, color]: [IconName, string] =
    insight.tone === "positive"
      ? ["thumb_up_alt_rounded", Colors.success]
      : insight.tone === "warning"
        ? ["lightbulb_rounded", Colors.warning]
        : ["auto_awesome_rounded", Colors.secondary];
  return (
    <NeuCard tone={NeuTones.lavenderCard} padding="20px 20px 8px">
      <div className="flex items-start">
        <span
          className="flex shrink-0 items-center justify-center"
          style={{ width: 38, height: 38, borderRadius: 999, background: withAlpha(color, 0.15) }}
        >
          <Icon name={icon} size={20} color={color} />
        </span>
        <div className="min-w-0 flex-1" style={{ marginLeft: 12 }}>
          <p className="font-inter" style={HS.label}>
            Nhận xét từ AI Coach
          </p>
          <p className="font-inter" style={{ ...HS.body, color: Colors.inkSoft, fontSize: 13.5, marginTop: 4 }}>
            {insight.message}
          </p>
        </div>
      </div>
      <div className="flex justify-end">
        <button
          type="button"
          onClick={onAsk}
          className="flex items-center rounded-full transition-colors hover:bg-[rgba(124,58,237,0.06)]"
          style={{ minHeight: 44, padding: "0 12px", color: Colors.secondary, cursor: "pointer" }}
        >
          <Icon name="chat_bubble_rounded" size={16} />
          <span className="font-inter" style={{ ...HS.link, marginLeft: 8 }}>
            Hỏi Coach
          </span>
        </button>
      </div>
    </NeuCard>
  );
}
