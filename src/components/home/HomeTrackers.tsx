"use client";

// Các thẻ theo dõi bên dưới nhóm hành động của trang chủ: chuỗi tuần, cân nặng, tổng kết tuần.

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Icon } from "@/components/icons/Icon";
import { NeuCard, NeuSurface } from "@/components/neu";
import { toast } from "@/components/Toast";
import { parseDecimal } from "@/components/stats/statsUtil";
import { errorMessage } from "@/lib/api/client";
import { profileApi } from "@/lib/api/endpoints";
import type { HomeSummary } from "@/lib/api/models";
import { formatApiDate, formatInt, parseApiDate } from "@/lib/format";
import { NeuDepth, NeuTones, withAlpha } from "@/lib/neu";
import { invalidateNutrition, qk, queryClient } from "@/lib/query";
import { Bar, FOCUS, HS } from "@/components/home/HomeParts";
import {
  fmtKg,
  fmtWeightChange,
  weekSummaryText,
  type WeekDot,
  type WeeklySummary,
  type WeightPoint,
} from "@/components/home/homeLogic";
import { Colors } from "@/lib/colors";

type Streak = HomeSummary["streak"];

/** Nút chữ dạng link (vùng chạm ≥ 44px). */
function LinkButton({ children, onClick, label }: { children: React.ReactNode; onClick: () => void; label?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={`flex items-center rounded-full transition-colors hover:bg-[rgba(124,58,237,0.06)] ${FOCUS}`}
      style={{ minHeight: 44, padding: "0 12px", color: Colors.secondary, cursor: "pointer" }}
    >
      <span className="font-inter" style={HS.link}>
        {children}
      </span>
      <Icon name="chevron_right_rounded" size={18} color={Colors.secondary} />
    </button>
  );
}

// ── Chuỗi ngày + 7 chấm của tuần ────────────────────────────────────────────

export function StreakWeekCard({ streak, dots }: { streak: Streak; dots: WeekDot[] }) {
  const lit = dots.filter((d) => d.lit).length;
  return (
    <NeuCard radius={24} depth={NeuDepth.m} padding="16px">
      <div className="flex items-center">
        <NeuSurface tone={NeuTones.mainWhite} radius={14} depth={NeuDepth.s} flat width={42} height={42} className="flex shrink-0 items-center justify-center">
          <Icon name="local_fire_department_rounded" size={24} color={streak.current > 0 ? Colors.deepOrange : Colors.hint} />
        </NeuSurface>
        <div className="min-w-0 flex-1" style={{ marginLeft: 10 }}>
          <p className="whitespace-nowrap">
            <span className="font-baloo" style={{ ...HS.bigNumber, fontSize: 22 }}>
              {streak.current}
            </span>
            <span className="font-inter" style={{ ...HS.small, marginLeft: 4 }}>
              ngày liên tục
            </span>
          </p>
          <p className="truncate font-inter" style={HS.small}>
            Kỷ lục: {streak.best} ngày
          </p>
        </div>
        <span className="font-inter" style={{ ...HS.label, color: Colors.inkSubtle }}>
          Tuần này {lit}/7
        </span>
      </div>
      <div style={{ height: 14 }} />
      {/* Mô tả đầy đủ cho trình đọc màn hình; chấm chỉ là hình. */}
      <div role="img" aria-label={weekSummaryText(dots)} className="grid" style={{ gridTemplateColumns: "repeat(7, 1fr)", gap: 4 }}>
        {dots.map((d) => (
          <div key={d.label} aria-hidden className="flex flex-col items-center" style={{ gap: 6 }}>
            <span
              className="font-inter"
              style={{ fontSize: 12, fontWeight: d.isToday ? 700 : 600, color: d.isToday ? Colors.inkSoft : Colors.ink2, lineHeight: 1 }}
            >
              {d.label}
            </span>
            <span
              className="flex items-center justify-center"
              style={{
                width: 30,
                height: 30,
                borderRadius: 999,
                background: d.lit ? `linear-gradient(to bottom right, ${Colors.secondary}, ${Colors.pink600})` : d.isFuture ? "transparent" : Colors.lavenderRing,
                border: d.isFuture && !d.lit ? `1.5px dashed ${Colors.gray300}` : "none",
                // Hôm nay: viền tím tách khỏi nền bằng một vòng trắng.
                boxShadow: d.isToday ? `0 0 0 2px ${Colors.white}, 0 0 0 4px ${Colors.secondary}` : "none",
              }}
            >
              {d.lit && <Icon name="check_rounded" size={18} color={Colors.white} />}
            </span>
          </div>
        ))}
      </div>
    </NeuCard>
  );
}

// ── Cân nặng 30 ngày ────────────────────────────────────────────────────────

const SPARK_W = 300;
const SPARK_H = 56;

/** Sparkline SVG thuần. Đường kéo giãn theo bề ngang (non-scaling-stroke); chấm cuối là phần tử HTML để không bị méo. */
function Sparkline({ points }: { points: WeightPoint[] }) {
  const ks = points.map((p) => p.kg);
  const lo = Math.min(...ks);
  const hi = Math.max(...ks);
  const span = hi - lo || 1;
  const px = (x: number) => 6 + (x / 29) * (SPARK_W - 12);
  const py = (kg: number) => 6 + (1 - (kg - lo) / span) * (SPARK_H - 12);
  const line = points.map((p) => `${px(p.x).toFixed(1)},${py(p.kg).toFixed(1)}`).join(" ");
  const last = points[points.length - 1];
  const area = `${px(points[0].x).toFixed(1)},${SPARK_H} ${line} ${px(last.x).toFixed(1)},${SPARK_H}`;
  return (
    <div className="relative w-full" style={{ height: SPARK_H }} aria-hidden>
      <svg width="100%" height={SPARK_H} viewBox={`0 0 ${SPARK_W} ${SPARK_H}`} preserveAspectRatio="none" style={{ display: "block", overflow: "visible" }}>
        <defs>
          <linearGradient id="home-weight-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={Colors.secondary} stopOpacity="0.18" />
            <stop offset="100%" stopColor={Colors.secondary} stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon points={area} fill="url(#home-weight-area)" />
        <polyline points={line} fill="none" stroke={Colors.secondary} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </svg>
      <span
        className="absolute"
        style={{
          left: `${(px(last.x) / SPARK_W) * 100}%`,
          top: py(last.kg),
          width: 10,
          height: 10,
          marginLeft: -5,
          marginTop: -5,
          borderRadius: 999,
          background: Colors.pink600,
          boxShadow: `0 0 0 3px ${Colors.white}`,
        }}
      />
    </div>
  );
}

/** Ô nhập cân nặng gọn (chưa có sheet riêng nên nhập ngay tại thẻ). */
function WeightInput({ date, onDone, autoFocus }: { date: string; onDone: () => void; autoFocus?: boolean }) {
  const [text, setText] = useState("");
  const save = useMutation({
    mutationFn: async (kg: number) => profileApi.updateWeight(parseApiDate(date || formatApiDate(new Date())), kg),
    onSuccess: async () => {
      // Làm mới hồ sơ (cân nặng hồ sơ có thể đổi), ngày/tháng và home (nhiệm vụ cân nặng).
      await queryClient.invalidateQueries({ queryKey: qk.profile });
      invalidateNutrition();
      toast.success("Đã lưu cân nặng.");
      onDone();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const submit = () => {
    const v = parseDecimal(text);
    if (v === null || v < 30 || v > 300) {
      toast.error("Cân nặng phải từ 30 đến 300 kg.");
      return;
    }
    save.mutate(v);
  };
  return (
    <form
      className="flex items-center"
      style={{ gap: 8 }}
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <label className="flex-1" style={{ minWidth: 0 }}>
        <span className="sr-only">Cân nặng hôm nay (kg)</span>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          inputMode="decimal"
          autoComplete="off"
          autoFocus={autoFocus}
          placeholder="Cân nặng hôm nay (kg)"
          className={`w-full font-inter ${FOCUS}`}
          style={{ height: 44, borderRadius: 14, padding: "0 14px", fontSize: 15, color: Colors.inkSoft, background: Colors.white, boxShadow: `inset 0 0 0 1.5px ${Colors.gray300}` }}
        />
      </label>
      <button
        type="submit"
        disabled={save.isPending}
        className={`font-baloo ${FOCUS}`}
        style={{
          height: 44,
          padding: "0 18px",
          borderRadius: 14,
          fontSize: 15,
          fontWeight: 700,
          color: Colors.white,
          background: `linear-gradient(to bottom right, ${Colors.secondary}, ${Colors.pink600})`,
          opacity: save.isPending ? 0.6 : 1,
          cursor: save.isPending ? "default" : "pointer",
        }}
      >
        Lưu
      </button>
    </form>
  );
}

export function WeightCard({
  points,
  loading,
  weightLogged,
  date,
}: {
  points: WeightPoint[];
  loading: boolean;
  weightLogged: boolean;
  date: string;
}) {
  const [editing, setEditing] = useState(false);
  const last = points.length ? points[points.length - 1] : null;
  const first = points.length ? points[0] : null;
  const delta = last && first && points.length >= 2 ? last.kg - first.kg : null;
  const summary = last
    ? `Cân nặng gần nhất ${fmtKg(last.kg)} kg.${delta != null ? ` Thay đổi ${fmtWeightChange(delta)} trong 30 ngày.` : " Chưa đủ dữ liệu để so sánh."}`
    : "Chưa có dữ liệu cân nặng trong 30 ngày qua.";

  return (
    // minHeight cố định để chuyển loading → có dữ liệu / lời nhắc không làm nhảy bố cục.
    <NeuCard radius={24} depth={NeuDepth.m} padding="16px" style={{ minHeight: 190 }}>
      <div className="flex items-center">
        <span aria-hidden className="flex shrink-0 items-center justify-center" style={{ width: 32, height: 32, borderRadius: 999, background: withAlpha(Colors.secondary, 0.1) }}>
          <Icon name="monitor_weight_rounded" size={18} color={Colors.secondary} />
        </span>
        <h2 className="flex-1 font-baloo" style={{ ...HS.cardTitle, marginLeft: 10 }}>
          Cân nặng
        </h2>
        {last && !weightLogged && !editing && (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className={`rounded-full ${FOCUS}`}
            style={{ minHeight: 44, padding: "0 12px", margin: "-8px -6px -8px 0", cursor: "pointer" }}
          >
            <span className="font-inter" style={HS.link}>
              Ghi cân hôm nay
            </span>
          </button>
        )}
      </div>
      <div style={{ height: 10 }} />
      {loading ? (
        <div aria-hidden className="home-skel" style={{ height: 100, borderRadius: 16 }} />
      ) : last ? (
        <>
          <div role="img" aria-label={summary}>
            <div className="flex items-baseline" aria-hidden>
              <span className="font-baloo" style={{ ...HS.bigNumber, fontSize: 26 }}>
                {fmtKg(last.kg)}
              </span>
              <span className="font-inter" style={{ ...HS.small, marginLeft: 4 }}>
                kg
              </span>
              <span className="flex-1" />
              <span className="font-inter" style={{ ...HS.label, color: Colors.inkSubtle }}>
                {delta != null ? `${fmtWeightChange(delta)} / 30 ngày` : "Chưa đủ dữ liệu để so sánh"}
              </span>
            </div>
            <div style={{ height: 8 }} />
            {/* Dưới 4 lần cân thì đường xu hướng không có nghĩa — chỉ hiện số. */}
            {points.length >= 4 && <Sparkline points={points} />}
          </div>
          {editing && (
            <div style={{ marginTop: 12 }}>
              <WeightInput date={date} autoFocus onDone={() => setEditing(false)} />
            </div>
          )}
        </>
      ) : (
        <div>
          <p className="font-inter" style={{ ...HS.body, color: Colors.inkSubtle, marginBottom: 12 }}>
            Chưa có cân nặng trong 30 ngày qua. Ghi cân để theo dõi xu hướng của bạn.
          </p>
          <WeightInput date={date} onDone={() => setEditing(false)} />
        </div>
      )}
    </NeuCard>
  );
}

// ── Tổng kết tuần (Chủ nhật & Thứ Hai) ──────────────────────────────────────

export function WeeklySummaryCard({ data, onOpen }: { data: WeeklySummary; onOpen: () => void }) {
  const { loggedDays, avgKcal, targetKcal, proteinChangePct: pct } = data;
  const protein =
    pct == null ? null : Math.abs(pct) < 3 ? "Đạm giữ ổn định so với tuần trước" : `Đạm ${pct > 0 ? "tăng" : "giảm"} ${Math.abs(pct)}% so với tuần trước`;
  return (
    <NeuCard tone={NeuTones.lavenderCard} radius={24} depth={NeuDepth.m} padding="16px 16px 4px" role="region" aria-label="Tổng kết tuần qua">
      <div className="flex items-center">
        <span aria-hidden className="flex shrink-0 items-center justify-center" style={{ width: 32, height: 32, borderRadius: 999, background: withAlpha(Colors.secondary, 0.12) }}>
          <Icon name="insights_rounded" size={18} color={Colors.secondary} />
        </span>
        <h2 className="flex-1 font-baloo" style={{ ...HS.cardTitle, marginLeft: 10 }}>
          Tổng kết tuần qua
        </h2>
      </div>
      <div style={{ height: 12 }} />
      <p className="font-inter" style={{ ...HS.body, color: Colors.inkSoft }}>
        <span className="font-baloo" style={{ fontSize: 20, fontWeight: 700 }}>
          {formatInt(avgKcal)}
        </span>{" "}
        kcal/ngày{targetKcal != null ? ` · mục tiêu ${formatInt(targetKcal)}` : ""}
      </p>
      {targetKcal != null && targetKcal > 0 && (
        <div style={{ marginTop: 6 }}>
          <Bar ratio={avgKcal / targetKcal} height={6} gradient={`linear-gradient(to right, ${Colors.violet400}, ${Colors.secondary})`} />
        </div>
      )}
      <ul className="font-inter" style={{ ...HS.body, color: Colors.inkSubtle, marginTop: 10 }}>
        <li>Đã ghi {loggedDays}/7 ngày</li>
        {protein && <li>{protein}</li>}
      </ul>
      <div className="flex justify-end">
        <LinkButton onClick={onOpen}>Xem chi tiết</LinkButton>
      </div>
    </NeuCard>
  );
}
