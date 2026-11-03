"use client";

// Avatar, tiêu đề và pill lượt hỏi của AI Coach.

import { Icon } from "@/components/icons/Icon";
import { Colors } from "@/lib/colors";

/** Cùng gradient với nút clay tím — bong bóng người dùng và avatar AI. */
export const VIOLET_GRADIENT = `linear-gradient(to bottom, ${Colors.clayTop}, ${Colors.clayBottom})`;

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
        border: `${size >= 64 ? 4 : 2}px solid ${Colors.white}`,
        boxShadow: `0 ${size * 0.12}px ${size * 0.4}px rgba(98,51,196,0.28)`,
      }}
    >
      <Icon name="auto_awesome_rounded" size={size * 0.48} color={Colors.white} />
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
        <p className="truncate font-inter" style={{ marginTop: 2, fontSize: 12.5, color: Colors.ink2 }}>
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
  const fg = out ? Colors.danger : low ? Colors.warningInk : Colors.violetInk;
  const bg = out ? Colors.errorTint : low ? "#FBF2DC" : Colors.violetTint;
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
