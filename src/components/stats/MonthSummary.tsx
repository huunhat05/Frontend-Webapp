"use client";

// Thẻ tổng quan tháng + thẻ thông báo + skeleton của chế độ Tháng.

import { Icon, type IconName } from "@/components/icons/Icon";
import { NeuButton, NeuCard, NeuSurface } from "@/components/neu";
import { Spinner } from "@/components/neu/Spinner";
import { dayHasData, type NutritionMonthData } from "@/lib/api/models";
import { NeuDepth, NeuTones, withAlpha } from "@/lib/neu";
import { clamp, FitBox, useTween } from "./statsUtil";
import { Colors } from "@/lib/colors";
import { fmt0, fmt1, LEVELS, levelOf, T } from "./monthLevels";

function weightText(weights: number[]): string {
  const first = weights[0];
  const last = weights[weights.length - 1];
  if (weights.length === 1) return `${fmt1(last)} kg`;
  const diff = last - first;
  const sign = diff > 0 ? "+" : "";
  const change = Math.abs(diff) < 0.05 ? "không đổi" : `${sign}${fmt1(diff)} kg`;
  return `${fmt1(first)} → ${fmt1(last)} kg (${change})`;
}

export function MonthSummaryCard({ data }: { data: NutritionMonthData }) {
  if (data.loggedDays === 0) {
    return (
      <MessageCard
        icon="event_note_rounded"
        message={"Tháng này chưa ghi bữa ăn nào.\nBấm vào một ngày trên lịch để bắt đầu ghi."}
      />
    );
  }

  const targets = data.targets;
  const avg = data.average;
  const [yy, mm] = data.month.split("-").map(Number);
  const monthNum = mm;
  const now = new Date();
  const isCurrentMonth = yy === now.getFullYear() && mm === now.getMonth() + 1;
  // Tháng hiện tại chỉ tính tới hôm nay, không tính các ngày chưa tới.
  const countable = isCurrentMonth ? now.getDate() : data.days.length;
  const onTargetDays =
    targets == null
      ? null
      : data.days.filter((d) => dayHasData(d) && levelOf(d.totals?.calories ?? 0, targets.calories) === "onTarget").length;
  const weights = data.days.filter((d) => d.weightKg != null).map((d) => d.weightKg as number);

  return (
    <NeuCard tone={NeuTones.lavenderCard} padding={18}>
      <div className="font-inter" style={T.cardTitle}>
        Tổng quan tháng {monthNum}
      </div>
      <div style={{ height: 14 }} />
      <div className="flex" style={{ gap: 10 }}>
        <StatTile value={String(data.loggedDays)} unit={`/${countable} ngày`} label="Đã ghi" />
        <StatTile
          value={fmt0(avg.calories)}
          unit={targets ? `/${fmt0(targets.calories)} kcal` : "kcal"}
          label="TB mỗi ngày"
        />
        {onTargetDays != null && (
          <StatTile value={String(onTargetDays)} unit="ngày" label="Đạt mục tiêu" valueColor={LEVELS.onTarget.color} />
        )}
      </div>
      <div style={{ height: 18 }} />
      <div className="font-inter" style={T.cardTitle}>
        Trung bình mỗi ngày đã ghi
      </div>
      <div style={{ height: 10 }} />
      <MacroBar label="Chất béo" value={avg.fatG} target={targets?.fatG} color={Colors.amber400} />
      <div style={{ height: 10 }} />
      <MacroBar label="Tinh bột" value={avg.carbsG} target={targets?.carbsG} color={Colors.emerald400} />
      <div style={{ height: 10 }} />
      <MacroBar label="Protein" value={avg.proteinG} target={targets?.proteinG} color={Colors.violet400} />
      <div style={{ height: 16 }} />
      <InfoRow icon="local_fire_department_rounded" label="Tổng calo cả tháng" value={`${fmt0(data.totals.calories)} kcal`} />
      {weights.length > 0 && (
        <>
          <div style={{ height: 8 }} />
          <InfoRow icon="monitor_weight_rounded" label="Cân nặng" value={weightText(weights)} />
        </>
      )}
    </NeuCard>
  );
}

function StatTile({ value, unit, label, valueColor }: { value: string; unit: string; label: string; valueColor?: string }) {
  return (
    <div className="min-w-0" style={{ flex: 1 }}>
      <NeuSurface tone={NeuTones.mainWhite} radius={18} depth={NeuDepth.s} flat style={{ padding: "12px 10px 10px 10px" }}>
        <FitBox>
          <span className="font-baloo" style={{ ...T.statValue, color: valueColor ?? Colors.inkSoft, display: "block", whiteSpace: "nowrap" }}>
            {value}
          </span>
        </FitBox>
        <div className="truncate font-inter" style={T.statUnit}>
          {unit}
        </div>
        <div style={{ height: 6 }} />
        <div className="truncate font-inter" style={T.statLabel}>
          {label}
        </div>
      </NeuSurface>
    </div>
  );
}

function MacroBar({ label, value, target, color }: { label: string; value: number; target?: number | null; color: string }) {
  const ratio = target == null || target <= 0 ? 0 : clamp(value / target, 0, 1);
  const v = useTween(ratio, 450);
  return (
    <div>
      <div className="flex">
        <span className="flex-1 font-inter" style={T.body}>
          {label}
        </span>
        <span className="font-inter" style={T.bodyStrong}>
          {target != null ? `${fmt0(value)}/${fmt0(target)}g` : `${fmt0(value)}g`}
        </span>
      </div>
      <div style={{ height: 5 }} />
      <div className="relative overflow-hidden" style={{ height: 8, borderRadius: 6, background: withAlpha(color, 0.18) }}>
        <div className="absolute inset-y-0 left-0" style={{ width: `${v * 100}%`, background: color, borderRadius: 6 }} />
      </div>
    </div>
  );
}

function InfoRow({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  return (
    <div className="flex items-center">
      <Icon name={icon} size={18} color={Colors.violet400} />
      <span style={{ width: 8 }} />
      <span className="flex-1 font-inter" style={T.body}>
        {label}
      </span>
      <span style={{ width: 8 }} />
      <span className="min-w-0 text-right font-inter" style={T.bodyStrong}>
        {value}
      </span>
    </div>
  );
}

export function MessageCard({
  icon,
  message,
  actionLabel,
  onAction,
}: {
  icon: IconName;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <NeuCard tone={NeuTones.lavenderCard} padding="26px 20px">
      <div className="flex flex-col items-center">
        <Icon name={icon} size={34} color={Colors.violet400} />
        <div style={{ height: 10 }} />
        <p className="whitespace-pre-line text-center font-inter" style={T.body}>
          {message}
        </p>
        {actionLabel && (
          <>
            <div style={{ height: 14 }} />
            <NeuButton tone="violetPink" width={150} height={44} onClick={onAction}>
              <span className="font-baloo" style={{ fontSize: 15, fontWeight: 700 }}>
                {actionLabel}
              </span>
            </NeuButton>
          </>
        )}
      </div>
    </NeuCard>
  );
}

export function SummarySkeleton() {
  return (
    <NeuCard tone={NeuTones.lavenderCard} padding="54px 20px">
      <div className="flex justify-center">
        <Spinner size={26} stroke={3} color={Colors.violet400} />
      </div>
    </NeuCard>
  );
}
