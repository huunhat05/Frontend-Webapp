"use client";

// Widget con của trang chủ — port các widget private `_Xxx` trong home_screen.dart.

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Icon, type IconName } from "@/components/icons/Icon";
import { NeuCard, NeuChip, NeuSurface } from "@/components/neu";
import { formatInt } from "@/lib/format";
import { NeuDepth, NeuTones, withAlpha } from "@/lib/neu";
import type {
  HomeAchievement,
  HomeMission,
  HomeSummary,
  MealType,
} from "@/lib/api/models";

export const INK = "#1F2937";
export const MUTED = "#6B7280";
export const FAINT = "#9CA3AF";
export const VIOLET = "#7C3AED";
export const GREEN = "#10B981";
export const DEEP_ORANGE = "#FF5722";

const PURPLE_GRADIENT = "linear-gradient(to bottom right, #A78BFA, #818CF8)";

type Streak = HomeSummary["streak"];
type Points = HomeSummary["points"];
type Today = HomeSummary["today"];
type Insight = NonNullable<HomeSummary["insight"]>;

// ── Kiểu chữ (_HS) ──────────────────────────────────────────────────────────

export const HS = {
  appBarTitle: { fontSize: 32, fontWeight: 400, color: "#000", lineHeight: 1, letterSpacing: -0.5 },
  pill: { fontSize: 12, color: "rgba(0,0,0,0.87)", lineHeight: 1, fontWeight: 600 },
  greeting: { fontSize: 22, fontWeight: 700, color: INK, lineHeight: 1.15 },
  greetingSub: { fontSize: 13, fontWeight: 500, color: MUTED },
  greetingLarge: { fontSize: 28, fontWeight: 700, color: INK, lineHeight: 1.15 },
  greetingSubLarge: { fontSize: 14, fontWeight: 500, color: MUTED },
  cardTitle: { fontSize: 16, fontWeight: 700, color: INK, lineHeight: 1.2 },
  label: { fontSize: 12, fontWeight: 600, color: MUTED },
  body: { fontSize: 13, fontWeight: 500, color: MUTED, lineHeight: 1.4 },
  bigNumber: { fontSize: 26, fontWeight: 700, color: INK, lineHeight: 1.05 },
  small: { fontSize: 11.5, fontWeight: 500, color: FAINT },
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

export function Greeting({ fullName, streak, large = false }: { fullName: string | null | undefined; streak: Streak; large?: boolean }) {
  // Tên gọi của người Việt là từ cuối cùng trong họ tên.
  const parts = (fullName ?? "").trim().split(/\s+/);
  const name = parts[parts.length - 1] ?? "";
  const hour = new Date().getHours();
  const hello = hour < 11 ? "Chào buổi sáng" : hour < 14 ? "Chào buổi trưa" : hour < 18 ? "Chào buổi chiều" : "Chào buổi tối";
  const sub = streak.loggedToday
    ? "Hôm nay bạn đã bắt đầu ghi rồi, tiếp tục nhé."
    : streak.current > 0
      ? `Ghi một bữa hôm nay để giữ chuỗi ${streak.current} ngày.`
      : "Ghi bữa đầu tiên để bắt đầu chuỗi ngày của bạn.";
  return (
    <div>
      <h1 className="truncate font-baloo" style={large ? HS.greetingLarge : HS.greeting}>
        {name === "" ? `${hello}!` : `${hello}, ${name}!`}
      </h1>
      <p className="font-inter" style={{ marginTop: 2, ...(large ? HS.greetingSubLarge : HS.greetingSub) }}>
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
        style={{
          height: "100%",
          width: `${v * 100}%`,
          borderRadius: height,
          background: gradient ?? color,
          transition: "width 500ms cubic-bezier(0.215, 0.61, 0.355, 1)",
        }}
      />
    </div>
  );
}

// ── 1. Tóm tắt hôm nay ──────────────────────────────────────────────────────

export function TodayStrip({ today, onOpen }: { today: Today; onOpen: () => void }) {
  const eaten = today.totals.calories;
  const target = today.targets?.calories ?? null;
  const ratio = target == null || target <= 0 ? 0 : Math.min(1, Math.max(0, eaten / target));
  let note: string;
  if (target == null) note = "Hoàn thiện hồ sơ để có mục tiêu calo";
  else if (eaten > target) note = `Vượt ${formatInt(eaten - target)} kcal`;
  else note = `Còn ${formatInt(target - eaten)} kcal`;

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`Hôm nay đã ăn ${formatInt(eaten)} kcal. ${note}. Xem chi tiết`}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen();
        }
      }}
      className="cursor-pointer rounded-[28px] outline-offset-2"
    >
      <NeuCard raised tone={NeuTones.lavenderCard} padding="14px 14px 16px 18px">
        <div className="flex items-center">
          <span className="flex-1 font-inter" style={HS.label}>
            Hôm nay
          </span>
          <span className="font-inter" style={HS.link}>
            Chi tiết
          </span>
          <Icon name="chevron_right_rounded" size={18} color={VIOLET} />
        </div>
        <div style={{ height: 4 }} />
        <div className="flex items-baseline">
          <span className="font-baloo" style={HS.bigNumber}>
            {formatInt(eaten)}
          </span>
          <span className="font-inter" style={{ ...HS.body, marginLeft: 5, whiteSpace: "nowrap" }}>
            {target != null ? `/ ${formatInt(target)} kcal` : "kcal"}
          </span>
          <span
            className="min-w-0 flex-1 text-right font-inter"
            style={{
              ...HS.label,
              color: target != null && eaten > target ? "#F43F5E" : MUTED,
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }}
          >
            {note}
          </span>
        </div>
        <div style={{ height: 10 }} />
        <div style={{ paddingRight: 4 }}>
          <Bar ratio={ratio} height={10} gradient={PURPLE_GRADIENT} />
        </div>
      </NeuCard>
    </div>
  );
}

// ── 2. Bữa tiếp theo ────────────────────────────────────────────────────────

const MEAL_LABEL: Record<MealType, string> = {
  BREAKFAST: "Bữa sáng",
  LUNCH: "Bữa trưa",
  DINNER: "Bữa tối",
  SNACK: "Bữa phụ",
};

/** Bữa nên ghi tiếp theo theo giờ hiện tại; null khi đã ghi đủ 3 bữa chính. */
function nextMeal(logged: MealType[], hour: number): MealType | null {
  const mains: MealType[] = ["BREAKFAST", "LUNCH", "DINNER"];
  const byTime: MealType =
    hour >= 5 && hour < 10 ? "BREAKFAST" : hour >= 10 && hour < 14 ? "LUNCH" : hour >= 17 && hour < 22 ? "DINNER" : "SNACK";
  if (!logged.includes(byTime)) return byTime;
  const from = mains.indexOf(byTime);
  for (let i = from < 0 ? 0 : from + 1; i < mains.length; i++) {
    if (!logged.includes(mains[i])) return mains[i];
  }
  return mains.every((m) => logged.includes(m)) ? null : mains.find((m) => !logged.includes(m))!;
}

const MEAL_GRADIENTS: Record<MealType, [string, string]> = {
  BREAKFAST: ["#38BDF8", "#818CF8"],
  LUNCH: ["#FBBF24", "#F97316"],
  DINNER: ["#F472B6", "#A855F7"],
  SNACK: ["#34D399", "#14B8A6"],
};
const MEAL_ICONS: Record<MealType, IconName> = {
  BREAKFAST: "wb_twilight_rounded",
  LUNCH: "wb_sunny_rounded",
  DINNER: "nightlight_round",
  SNACK: "cookie_rounded",
};

export function NextMealCard({ today, onCamera, onSuggest }: { today: Today; onCamera: () => void; onSuggest: () => void }) {
  const meal = nextMeal(today.loggedMealTypes, new Date().getHours());
  const targets = today.targets;
  const colors = meal == null ? ["#34D399", "#10B981"] : MEAL_GRADIENTS[meal];

  let title: string;
  let subtitle: string;
  if (meal == null) {
    title = "Đã ghi đủ 3 bữa chính";
    subtitle = "Tuyệt vời! Còn ăn thêm gì thì ghi vào bữa phụ nhé.";
  } else {
    title = MEAL_LABEL[meal];
    if (targets == null) {
      subtitle = "Chụp món để Snaf tính calo và dinh dưỡng giúp bạn.";
    } else {
      const kcal = targets.calories - today.totals.calories;
      const protein = targets.proteinG - today.totals.proteinG;
      subtitle =
        kcal <= 0
          ? "Bạn đã đủ calo hôm nay, nên chọn món thật nhẹ."
          : `Hôm nay còn ${formatInt(kcal)} kcal${protein > 0 ? ` và ${formatInt(protein)}g protein` : ""}.`;
    }
  }

  return (
    <div
      style={{
        borderRadius: 28,
        background: `linear-gradient(to bottom right, ${colors[0]}, ${colors[1]})`,
        boxShadow: `0 10px 22px ${withAlpha(colors[1], 0.35)}`,
        padding: "16px 18px",
      }}
    >
      <div className="flex items-start">
        <div className="min-w-0 flex-1">
          <p className="font-inter" style={HS.onGradientLabel}>
            {meal == null ? "HÔM NAY" : "BỮA TIẾP THEO"}
          </p>
          <p className="font-baloo" style={{ ...HS.onGradientTitle, marginTop: 4 }}>
            {title}
          </p>
          <p className="font-inter" style={{ ...HS.onGradient, marginTop: 4 }}>
            {subtitle}
          </p>
        </div>
        <span
          className="flex shrink-0 items-center justify-center"
          style={{ marginLeft: 10, width: 48, height: 48, borderRadius: 999, background: "rgba(255,255,255,0.24)" }}
        >
          <Icon name={meal == null ? "check_rounded" : MEAL_ICONS[meal]} size={26} color="#fff" />
        </span>
      </div>
      <div className="flex" style={{ marginTop: 14, gap: 10 }}>
        <WhiteAction icon="photo_camera_rounded" label="Chụp món" onClick={onCamera} />
        <WhiteAction icon="auto_awesome_rounded" label="Xem gợi ý" onClick={onSuggest} />
      </div>
    </div>
  );
}

function WhiteAction({ icon, label, onClick }: { icon: IconName; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-w-0 flex-1 items-center justify-center bg-white transition-[background-color] hover:bg-[#F5F3FF] active:bg-[#EDE9FE]"
      style={{ height: 44, borderRadius: 16, cursor: "pointer" }}
    >
      <Icon name={icon} size={18} color={VIOLET} />
      <span className="truncate font-baloo" style={{ ...HS.actionOnWhite, marginLeft: 6 }}>
        {label}
      </span>
    </button>
  );
}

// ── 3. Chuỗi ngày, điểm & nhiệm vụ ──────────────────────────────────────────

/** Tương đương FittedBox(scaleDown, alignment: centerLeft). */
function FitScaleDown({ children }: { children: React.ReactNode }) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [h, setH] = useState<number | undefined>(undefined);
  useLayoutEffect(() => {
    const o = outer.current;
    const i = inner.current;
    if (!o || !i) return;
    const measure = () => {
      const iw = i.offsetWidth;
      const ow = o.clientWidth;
      const s = iw > ow && iw > 0 ? ow / iw : 1;
      setScale(s);
      setH(i.offsetHeight * s);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(o);
    ro.observe(i);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={outer} style={{ width: "100%", height: h, overflow: "visible" }}>
      <div ref={inner} style={{ width: "max-content", transform: `scale(${scale})`, transformOrigin: "left top" }}>
        {children}
      </div>
    </div>
  );
}

function StatTile({
  icon,
  iconColor,
  value,
  unit,
  footer,
}: {
  icon: IconName;
  iconColor: string;
  value: string;
  unit: string;
  footer: string;
}) {
  return (
    <NeuCard radius={22} depth={NeuDepth.m} padding="12px 12px 12px 14px" className="w-full">
      <div className="flex items-center">
        <NeuSurface
          tone={NeuTones.mainWhite}
          radius={14}
          depth={NeuDepth.s}
          flat
          width={42}
          height={42}
          className="flex shrink-0 items-center justify-center"
        >
          <Icon name={icon} size={24} color={iconColor} />
        </NeuSurface>
        <div className="min-w-0 flex-1" style={{ marginLeft: 10 }}>
          <FitScaleDown>
            <div className="flex items-baseline whitespace-nowrap">
              <span className="font-baloo" style={{ ...HS.bigNumber, fontSize: 22 }}>
                {value}
              </span>
              <span className="font-inter" style={{ ...HS.small, marginLeft: 4 }}>
                {unit}
              </span>
            </div>
          </FitScaleDown>
          <p className="truncate font-inter" style={{ ...HS.small, color: MUTED }}>
            {footer}
          </p>
        </div>
      </div>
    </NeuCard>
  );
}

export function StreakPointsRow({ streak, points }: { streak: Streak; points: Points }) {
  return (
    <div className="flex items-stretch" style={{ gap: 12 }}>
      <div className="flex min-w-0 flex-1">
        <StatTile
          icon="local_fire_department_rounded"
          iconColor={streak.current > 0 ? DEEP_ORANGE : FAINT}
          value={`${streak.current}`}
          unit="ngày liên tục"
          footer={`Kỷ lục: ${streak.best} ngày`}
        />
      </div>
      <div className="flex min-w-0 flex-1">
        <StatTile
          icon="emoji_events_rounded"
          iconColor="#F59E0B"
          value={formatInt(points.total)}
          unit="điểm"
          footer={`Hôm nay: +${points.today}`}
        />
      </div>
    </div>
  );
}

export function MissionsCard({ missions, points }: { missions: HomeMission[]; points: Points }) {
  const done = missions.filter((m) => m.completed).length;
  return (
    <NeuCard padding="16px 18px 10px">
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
    <NeuCard tone={NeuTones.lavenderCard} padding="16px 16px 12px">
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
      <div style={{ height: 10 }} />
      {wrap ? (
        <div className="flex flex-wrap" style={{ gap: 12 }}>
          {sorted.map((a) => (
            <div key={a.code} style={{ height: 138 }}>
              <BadgeTile item={a} />
            </div>
          ))}
        </div>
      ) : (
        // Cuộn ngang native; kéo tràn sát mép màn hình như ListView clipBehavior.none.
        <div
          className="no-scrollbar flex overflow-x-auto"
          style={{ height: 150, margin: `0 -${bleed}px`, padding: `6px ${bleed}px`, gap: 12, scrollSnapType: "none" }}
        >
          {sorted.map((a) => (
            <div key={a.code} className="shrink-0" style={{ height: 138 }}>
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
      style={{ width: 108, height: "100%" }}
    >
      <NeuCard width={108} radius={22} depth={NeuDepth.m} padding="12px 10px 10px" className="flex h-full flex-col items-center">
        <span
          className="flex shrink-0 items-center justify-center"
          style={{
            width: 46,
            height: 46,
            borderRadius: 999,
            background: a.unlocked ? `linear-gradient(to bottom right, ${colors[0]}, ${colors[1]})` : "#E5E7EB",
          }}
        >
          <Icon name={BADGE_ICONS[a.code] ?? "star_rounded"} size={24} color={a.unlocked ? "#fff" : FAINT} />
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
