"use client";

// Widget con của trang chủ — port các widget private `_Xxx` trong home_screen.dart.

import { useEffect, useState } from "react";
import { Icon, type IconName } from "@/components/icons/Icon";
import { NeuCard, NeuChip } from "@/components/neu";
import { formatInt } from "@/lib/format";
import { NeuDepth, NeuTones, withAlpha } from "@/lib/neu";
import type {
  HomeAchievement,
  HomeMission,
  HomeSummary,
} from "@/lib/api/models";

export const INK = "#1F2937";
export const MUTED = "#6B7280";
export const FAINT = "#9CA3AF";
export const VIOLET = "#7C3AED";
export const GREEN = "#10B981";
export const DEEP_ORANGE = "#FF5722";

/** Vòng focus bàn phím dùng chung cho mọi nút trên trang chủ. */
export const FOCUS = "outline-offset-2 focus-visible:outline-[2.5px] focus-visible:outline-[#7B5EA7]";

const PURPLE_GRADIENT = "linear-gradient(to bottom right, #A78BFA, #818CF8)";

type Points = HomeSummary["points"];
type Insight = NonNullable<HomeSummary["insight"]>;

// ── Kiểu chữ (_HS) ──────────────────────────────────────────────────────────

export const HS = {
  pill: { fontSize: 12, color: "rgba(0,0,0,0.87)", lineHeight: 1, fontWeight: 600 },
  greeting: { fontSize: 24, fontWeight: 700, color: INK, lineHeight: 1.15 },
  greetingSub: { fontSize: 14, fontWeight: 500, color: MUTED, lineHeight: 1.4 },
  greetingLarge: { fontSize: 30, fontWeight: 700, color: INK, lineHeight: 1.15 },
  greetingSubLarge: { fontSize: 15, fontWeight: 500, color: MUTED, lineHeight: 1.4 },
  cardTitle: { fontSize: 16, fontWeight: 700, color: INK, lineHeight: 1.2 },
  label: { fontSize: 12, fontWeight: 600, color: MUTED },
  body: { fontSize: 13, fontWeight: 500, color: MUTED, lineHeight: 1.4 },
  bigNumber: { fontSize: 26, fontWeight: 700, color: INK, lineHeight: 1.05 },
  small: { fontSize: 11.5, fontWeight: 500, color: MUTED },
  link: { fontSize: 12.5, fontWeight: 700, color: VIOLET },
  onGradientTitle: { fontSize: 20, fontWeight: 700, color: "#fff", lineHeight: 1.15 },
  onGradient: { fontSize: 13, fontWeight: 500, color: "#fff", lineHeight: 1.4 },
  onGradientLabel: { fontSize: 11.5, fontWeight: 700, color: "#fff", letterSpacing: 0.3 },
  actionOnWhite: { fontSize: 14, fontWeight: 700, color: VIOLET },
  missionTitle: { fontSize: 13.5, fontWeight: 600, color: INK },
  badgeTitle: { fontSize: 11.5, fontWeight: 700, color: INK, lineHeight: 1.2 },
} satisfies Record<string, React.CSSProperties>;

// ── Header: chuỗi / điểm ────────────────────────────────────────────────────

function Pill({ icon, iconColor, text }: { icon: IconName; iconColor: string; text: string }) {
  return (
    <NeuChip tone={NeuTones.pastelPill} height={34} radius={17} padding="0 10px">
      <span className="flex items-center whitespace-nowrap">
        <Icon name={icon} size={16} color={iconColor} />
        <span className="font-baloo-bhai" style={{ ...HS.pill, marginLeft: 4 }}>
          {text}
        </span>
      </span>
    </NeuChip>
  );
}

export function StreakPill({ current }: { current: number }) {
  return (
    <div role="img" aria-label={`Chuỗi ${current} ngày`}>
      <Pill icon="local_fire_department_rounded" iconColor={current > 0 ? DEEP_ORANGE : FAINT} text={`${current}`} />
    </div>
  );
}

export function PointsPill({ total }: { total: number }) {
  return (
    <div role="img" aria-label={`${total} điểm`}>
      <Pill icon="emoji_events_rounded" iconColor="#7B5EA7" text={`${formatInt(total)} điểm`} />
    </div>
  );
}

// ── Lời chào ────────────────────────────────────────────────────────────────

/** `sub` là câu phụ theo ngữ cảnh (xem contextualGreeting). */
export function Greeting({ fullName, sub, large = false }: { fullName: string | null | undefined; sub: string; large?: boolean }) {
  // Tên gọi của người Việt là từ cuối cùng trong họ tên.
  const parts = (fullName ?? "").trim().split(/\s+/);
  const name = parts[parts.length - 1] ?? "";
  const hour = new Date().getHours();
  const hello = hour < 11 ? "Chào buổi sáng" : hour < 14 ? "Chào buổi trưa" : hour < 18 ? "Chào buổi chiều" : "Chào buổi tối";
  return (
    <div>
      <h1 className="truncate font-baloo" style={large ? HS.greetingLarge : HS.greeting}>
        {name === "" ? (
          `${hello}!`
        ) : (
          <>
            {hello},{" "}
            {/* Tên người dùng tô tím thương hiệu (#7C3AED trên trắng ≈ 5.7:1) cho cảm giác thân mật. */}
            <span style={{ color: VIOLET }}>{name}!</span>
          </>
        )}
      </h1>
      <p className="font-inter" style={{ marginTop: 4, ...(large ? HS.greetingSubLarge : HS.greetingSub) }}>
        {sub}
      </p>
    </div>
  );
}

// ── Thanh tiến độ ───────────────────────────────────────────────────────────

/** Thanh tiến độ bo tròn, animation 500ms easeOutCubic khi giá trị đổi. */
export function Bar({ ratio, height = 6, gradient, color }: { ratio: number; height?: number; gradient?: string; color?: string }) {
  const target = Math.min(1, Math.max(0, Number.isFinite(ratio) ? ratio : 0));
  const [v, setV] = useState(0);
  useEffect(() => {
    const id = requestAnimationFrame(() => setV(target));
    return () => cancelAnimationFrame(id);
  }, [target]);
  return (
    <div
      role="presentation"
      className="relative w-full overflow-hidden"
      style={{ height, borderRadius: height, background: "rgba(124,58,237,0.122)" }}
    >
      <div
        className="home-t"
        style={{
          height: "100%",
          width: `${v * 100}%`,
          borderRadius: height,
          background: gradient ?? color,
          transition: "width 500ms cubic-bezier(0.215, 0.61, 0.355, 1)",
          // home-t: tắt khi người dùng giảm chuyển động (xem HOME_CSS).
        }}
      />
    </div>
  );
}

// ── Nhiệm vụ ────────────────────────────────────────────────────────────────

export function MissionsCard({ missions, points }: { missions: HomeMission[]; points: Points }) {
  const done = missions.filter((m) => m.completed).length;
  return (
    <NeuCard padding="20px 20px 12px">
      <div className="flex items-center">
        <h2 className="flex-1 font-baloo" style={HS.cardTitle}>
          Nhiệm vụ hôm nay
        </h2>
        <span className="font-inter" style={HS.label}>
          {done}/{missions.length} · {points.today}/{points.todayMax} điểm
        </span>
      </div>
      <div style={{ height: 10 }} />
      <Bar ratio={points.todayMax === 0 ? 0 : points.today / points.todayMax} height={8} gradient={PURPLE_GRADIENT} />
      <div style={{ height: 6 }} />
      {missions.map((m) => (
        <MissionRow key={m.code} mission={m} />
      ))}
    </NeuCard>
  );
}

function MissionRow({ mission: m }: { mission: HomeMission }) {
  const ratio = m.target <= 0 ? 0 : Math.min(1, Math.max(0, m.progress / m.target));
  const progressText =
    m.target <= 1 ? (m.completed ? "Đã xong" : m.description) : `${formatInt(m.progress)}/${formatInt(m.target)} ${m.unit}`;
  return (
    <div
      className="flex items-center"
      style={{ padding: "9px 0" }}
      role="group"
      aria-label={`${m.title}, ${progressText}, ${m.points} điểm${m.completed ? ", đã hoàn thành" : ""}`}
    >
      <span
        aria-hidden
        className="flex shrink-0 items-center justify-center"
        style={{
          width: 26,
          height: 26,
          borderRadius: 999,
          background: m.completed ? GREEN : "transparent",
          border: `2px solid ${m.completed ? GREEN : "#D1D5DB"}`,
          transition: "background-color 250ms ease, border-color 250ms ease",
        }}
      >
        {m.completed && <Icon name="check_rounded" size={17} color="#fff" />}
      </span>
      <div className="min-w-0 flex-1" style={{ marginLeft: 12 }}>
        <p className="font-inter" style={{ ...HS.missionTitle, ...(m.completed ? { color: MUTED } : null) }}>
          {m.title}
        </p>
        <p
          className="font-inter"
          style={{
            ...HS.small,
            marginTop: 2,
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {progressText}
        </p>
        {m.target > 1 && !m.completed && (
          <div style={{ marginTop: 5 }}>
            <Bar ratio={ratio} height={5} color="#A78BFA" />
          </div>
        )}
      </div>
      <span
        className="font-baloo"
        style={{
          marginLeft: 10,
          padding: "4px 9px",
          borderRadius: 12,
          background: m.completed ? withAlpha(GREEN, 0.14) : "rgba(124,58,237,0.078)",
          fontSize: 13,
          fontWeight: 700,
          color: m.completed ? "#059669" : VIOLET,
          lineHeight: 1.1,
        }}
      >
        +{m.points}
      </span>
    </div>
  );
}

// ── 4. Nhận xét từ AI Coach ─────────────────────────────────────────────────

export function InsightCard({ insight, onAsk }: { insight: Insight; onAsk: () => void }) {
  const [icon, color]: [IconName, string] =
    insight.tone === "positive"
      ? ["thumb_up_alt_rounded", GREEN]
      : insight.tone === "warning"
        ? ["lightbulb_rounded", "#F59E0B"]
        : ["auto_awesome_rounded", VIOLET];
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
          <p className="font-inter" style={{ ...HS.body, color: INK, fontSize: 13.5, marginTop: 4 }}>
            {insight.message}
          </p>
        </div>
      </div>
      <div className="flex justify-end">
        <button
          type="button"
          onClick={onAsk}
          className="flex items-center rounded-full transition-colors hover:bg-[rgba(124,58,237,0.06)]"
          style={{ minHeight: 44, padding: "0 12px", color: VIOLET, cursor: "pointer" }}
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

// ── 5. Thành tích ───────────────────────────────────────────────────────────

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
  STREAK_3: ["#FDBA74", "#F97316"],
  STREAK_7: ["#FB923C", "#EF4444"],
  STREAK_30: ["#FBBF24", "#D97706"],
  TARGET_7: ["#6EE7B7", "#10B981"],
  WEIGHT_5: ["#67E8F9", "#38BDF8"],
  POINTS_1000: ["#FDE68A", "#F59E0B"],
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
  const colors = BADGE_GRADIENTS[a.code] ?? ["#A78BFA", "#818CF8"];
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
            <Icon name={BADGE_ICONS[a.code] ?? "star_rounded"} size={24} color={a.unlocked ? "#fff" : "#8B8697"} />
          </span>
          {!a.unlocked && (
            // Ổ khoá nhỏ ở góc: huy hiệu chưa mở trông "đang chờ" thay vì bị vô hiệu hoá.
            <span
              aria-hidden
              className="absolute flex items-center justify-center"
              style={{ right: -4, bottom: -2, width: 20, height: 20, borderRadius: 999, background: "#fff", boxShadow: "0 1px 4px rgba(31,41,55,0.18)" }}
            >
              <Icon name="lock_rounded" size={12} color={MUTED} />
            </span>
          )}
        </span>
        <div style={{ height: 8 }} />
        <p
          className="min-h-0 w-full flex-1 text-center font-inter"
          style={{
            ...HS.badgeTitle,
            ...(a.unlocked ? null : { color: MUTED }),
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {a.title}
        </p>
        {a.unlocked ? (
          <p className="font-inter" style={{ ...HS.small, color: "#059669", fontWeight: 700 }}>
            Đã đạt
          </p>
        ) : (
          <>
            <Bar ratio={ratio} height={5} color="#A78BFA" />
            <p className="font-inter" style={{ ...HS.small, marginTop: 4 }}>
              {a.progress}/{a.target}
            </p>
          </>
        )}
      </NeuCard>
    </div>
  );
}
