"use client";

// Thành tích: dải huy hiệu.

import { Icon, type IconName } from "@/components/icons/Icon";
import { NeuCard } from "@/components/neu";
import { NeuDepth, withAlpha } from "@/lib/neu";
import type { HomeAchievement } from "@/lib/api/models";
import { Colors } from "@/lib/colors";
import { HS } from "./homeStyles";
import { Bar } from "./HomeBar";

const BADGE_ICONS: Record<string, IconName> = {
  FIRST_LOG: "flag_rounded",
  STREAK_3: "local_fire_department_rounded",
  STREAK_7: "whatshot_rounded",
  STREAK_30: "military_tech_rounded",
  MEALS_30: "restaurant_rounded",
  MEALS_100: "ramen_dining_rounded",
  TARGET_7: "track_changes_rounded",
  WEIGHT_5: "monitor_weight_rounded",
  POINTS_1000: "emoji_events_rounded",
};

/** Kích thước ô huy hiệu — rộng 104 để ở 375px lộ một phần ô thứ 4, gợi ý có thể cuộn ngang. */
export const BADGE_W = 104;
export const BADGE_H = 144;

const BADGE_GRADIENTS: Record<string, [string, string]> = {
  STREAK_3: ["#FDBA74", Colors.orange500],
  STREAK_7: ["#FB923C", Colors.error],
  STREAK_30: [Colors.amber400, Colors.amber600],
  TARGET_7: [Colors.emerald300, Colors.success],
  WEIGHT_5: [Colors.cyan300, Colors.sky400],
  POINTS_1000: [Colors.amber200, Colors.warning],
};

export function Achievements({ items, wrap = false, bleed = 18 }: { items: HomeAchievement[]; wrap?: boolean; bleed?: number }) {
  const unlocked = items.filter((a) => a.unlocked).length;
  // Đã mở khoá lên trước, còn lại xếp theo mức gần đạt nhất.
  const sorted = [...items].sort((a, b) => {
    if (a.unlocked !== b.unlocked) return a.unlocked ? -1 : 1;
    const ra = a.target === 0 ? 0 : a.progress / a.target;
    const rb = b.target === 0 ? 0 : b.progress / b.target;
    return rb - ra;
  });
  return (
    <section aria-label="Thành tích">
      <div className="flex items-center">
        <h2 className="flex-1 font-baloo" style={HS.cardTitle}>
          Thành tích
        </h2>
        <span className="font-inter" style={HS.label}>
          {unlocked}/{items.length} huy hiệu
        </span>
      </div>
      <div style={{ height: 12 }} />
      {wrap ? (
        <div className="flex flex-wrap" style={{ gap: 12 }}>
          {sorted.map((a) => (
            <div key={a.code} style={{ height: BADGE_H }}>
              <BadgeTile item={a} />
            </div>
          ))}
        </div>
      ) : (
        // Cuộn ngang native; kéo tràn sát mép màn hình như ListView clipBehavior.none.
        <div
          className="no-scrollbar flex overflow-x-auto"
          style={{ height: BADGE_H + 12, margin: `0 -${bleed}px`, padding: `6px ${bleed}px`, gap: 12, scrollSnapType: "none" }}
        >
          {sorted.map((a) => (
            <div key={a.code} className="shrink-0" style={{ height: BADGE_H }}>
              <BadgeTile item={a} />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function BadgeTile({ item: a }: { item: HomeAchievement }) {
  const colors = BADGE_GRADIENTS[a.code] ?? [Colors.violet400, Colors.indigo400];
  const ratio = a.target === 0 ? 0 : a.progress / a.target;
  return (
    <div
      title={a.description}
      role="group"
      aria-label={`${a.title}. ${a.description} ${a.unlocked ? "Đã đạt" : `${a.progress}/${a.target}`}`}
      style={{ width: BADGE_W, height: "100%" }}
    >
      <NeuCard width={BADGE_W} radius={24} depth={NeuDepth.m} padding="12px 8px 12px" className="flex h-full flex-col items-center">
        <span className="relative flex shrink-0">
          <span
            className="flex items-center justify-center"
            style={{
              width: 48,
              height: 48,
              borderRadius: 999,
              background: a.unlocked ? `linear-gradient(to bottom right, ${colors[0]}, ${colors[1]})` : "#ECEAF1",
              boxShadow: a.unlocked ? `0 4px 10px ${withAlpha(colors[1], 0.35)}` : "inset 0 0 0 1.5px #D9D5E3",
            }}
          >
            <Icon name={BADGE_ICONS[a.code] ?? "star_rounded"} size={24} color={a.unlocked ? Colors.white : "#8B8697"} />
          </span>
          {!a.unlocked && (
            // Ổ khoá nhỏ ở góc: huy hiệu chưa mở trông "đang chờ" thay vì bị vô hiệu hoá.
            <span
              aria-hidden
              className="absolute flex items-center justify-center"
              style={{ right: -4, bottom: -2, width: 20, height: 20, borderRadius: 999, background: Colors.white, boxShadow: "0 1px 4px rgba(31,41,55,0.18)" }}
            >
              <Icon name="lock_rounded" size={12} color={Colors.ink2} />
            </span>
          )}
        </span>
        <div style={{ height: 8 }} />
        <p
          className="min-h-0 w-full flex-1 text-center font-inter"
          style={{
            ...HS.badgeTitle,
            ...(a.unlocked ? null : { color: Colors.ink2 }),
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {a.title}
        </p>
        {a.unlocked ? (
          <p className="font-inter" style={{ ...HS.small, color: Colors.emerald600, fontWeight: 700 }}>
            Đã đạt
          </p>
        ) : (
          <>
            <Bar ratio={ratio} height={5} color={Colors.violet400} />
            <p className="font-inter" style={{ ...HS.small, marginTop: 4 }}>
              {a.progress}/{a.target}
            </p>
          </>
        )}
      </NeuCard>
    </div>
  );
}
