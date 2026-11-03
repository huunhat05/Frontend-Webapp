"use client";

// Thẻ nhiệm vụ hôm nay.

import { Icon } from "@/components/icons/Icon";
import { NeuCard } from "@/components/neu";
import { formatInt } from "@/lib/format";
import { withAlpha } from "@/lib/neu";
import type { HomeMission, HomeSummary } from "@/lib/api/models";
import { Colors, Alpha } from "@/lib/colors";
import { HS } from "./homeStyles";
import { Bar } from "./HomeBar";

const PURPLE_GRADIENT = `linear-gradient(to bottom right, ${Colors.violet400}, ${Colors.indigo400})`;

type Points = HomeSummary["points"];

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
          background: m.completed ? Colors.success : "transparent",
          border: `2px solid ${m.completed ? Colors.success : Colors.gray300}`,
          transition: "background-color 250ms ease, border-color 250ms ease",
        }}
      >
        {m.completed && <Icon name="check_rounded" size={17} color={Colors.white} />}
      </span>
      <div className="min-w-0 flex-1" style={{ marginLeft: 12 }}>
        <p className="font-inter" style={{ ...HS.missionTitle, ...(m.completed ? { color: Colors.ink2 } : null) }}>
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
            <Bar ratio={ratio} height={5} color={Colors.violet400} />
          </div>
        )}
      </div>
      <span
        className="font-baloo"
        style={{
          marginLeft: 10,
          padding: "4px 9px",
          borderRadius: 12,
          background: m.completed ? withAlpha(Colors.success, 0.14) : Alpha.violet078,
          fontSize: 13,
          fontWeight: 700,
          color: m.completed ? Colors.emerald600 : Colors.secondary,
          lineHeight: 1.1,
        }}
      >
        +{m.points}
      </span>
    </div>
  );
}
