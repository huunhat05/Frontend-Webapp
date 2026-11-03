"use client";

// Khối chỉ số của tab Hồ sơ: chuỗi ngày/điểm và chỉ số cơ thể.

import Link from "next/link";
import { Icon, type IconName } from "@/components/icons/Icon";
import { NeuCard } from "@/components/neu";
import { ACTIVITY_LABEL, type HealthProfile } from "@/lib/api/models";
import { NeuRadius } from "@/lib/neu";
import { useHomeSummary, useProfile } from "@/lib/query";
import { Routes } from "@/lib/routes";
import { T } from "./profileScreenTheme";

export function StatsRow() {
  const { data: home } = useHomeSummary();
  const n = (v?: number) => (v == null ? "—" : String(v));
  return (
    <NeuCard radius={NeuRadius.listItem} depth={5} padding={16}>
      <div className="flex items-center">
        <StatItem value={n(home?.streak.current)} label="Chuỗi ngày" />
        <Vline />
        <StatItem value={n(home?.streak.best)} label="Kỷ lục" />
        <Vline />
        <StatItem value={n(home?.points.total)} label="Điểm" />
      </div>
    </NeuCard>
  );
}

const fmtNum = (v: number) => (Number.isInteger(v) ? v.toFixed(0) : v.toFixed(1));

function bmiLabel(bmi: number) {
  if (bmi < 18.5) return "Thiếu cân";
  if (bmi < 25) return "Bình thường";
  if (bmi < 30) return "Thừa cân";
  return "Béo phì";
}

/** Chỉ số cơ thể từ hồ sơ sức khỏe; chạm để sửa. Chưa xong → lời mời hoàn thiện. */
export function BodyCard() {
  const { data: p } = useProfile();
  const h = p?.heightCm;
  const w = p?.weightKg;
  let child: React.ReactNode;
  if (!p || h == null || w == null || h <= 0) {
    child = (
      <div className="flex items-center">
        <Icon name="monitor_weight_outlined" size={22} color={T.text2} />
        <span className="ml-3 min-w-0 flex-1 font-inter text-[13px] leading-[1.4]" style={{ color: T.text2 }}>
          Hoàn thiện hồ sơ để Snaf tính mục tiêu calo cho bạn.
        </span>
        <Icon name="chevron_right_rounded" size={18} color={T.hint} />
      </div>
    );
  } else {
    const bmi = w / ((h / 100) * (h / 100));
    child = <BodyDetails p={p} h={h} w={w} bmi={bmi} />;
  }
  return (
    <Link href={Routes.profileEdit} aria-label="Chỉnh sửa chỉ số cơ thể" className="block rounded-[24px]">
      <NeuCard radius={NeuRadius.listItem} depth={5} width="100%" padding={16}>
        {child}
      </NeuCard>
    </Link>
  );
}

function BodyDetails({ p, h, w, bmi }: { p: HealthProfile; h: number; w: number; bmi: number }) {
  const target = p.targetWeightKg;
  const kcal = p.targets?.calories;
  return (
    <div>
      <div className="flex items-center">
        <StatItem value={`${fmtNum(w)} kg`} label="Cân nặng" />
        <Vline />
        <StatItem value={`${fmtNum(h)} cm`} label="Chiều cao" />
        <Vline />
        <StatItem value={bmi.toFixed(1)} label="BMI" />
      </div>
      <div style={{ padding: "12px 0" }}>
        <div style={{ height: 1, background: T.divider }} />
      </div>
      <BodyLine icon="monitor_weight_outlined" label="Phân loại BMI" value={bmiLabel(bmi)} />
      <div style={{ height: 8 }} />
      <BodyLine icon="local_fire_department_outlined" label="Mục tiêu calo" value={kcal != null ? `${kcal.toFixed(0)} kcal/ngày` : "—"} />
      {target != null && (
        <>
          <div style={{ height: 8 }} />
          <BodyLine icon="flag_outlined" label="Cân nặng mục tiêu" value={`${fmtNum(target)} kg`} />
        </>
      )}
      {p.activityLevel != null && (
        <>
          <div style={{ height: 8 }} />
          <BodyLine icon="directions_run_rounded" label="Mức vận động" value={ACTIVITY_LABEL[p.activityLevel]} />
        </>
      )}
    </div>
  );
}

function BodyLine({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  return (
    <div className="flex items-center">
      <Icon name={icon} size={18} color={T.text2} />
      <span className="ml-2.5 min-w-0 flex-1 font-inter text-[13px]" style={{ color: T.text2 }}>
        {label}
      </span>
      <span className="font-inter text-[13px] font-semibold" style={{ color: T.text }}>
        {value}
      </span>
    </div>
  );
}

function StatItem({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center">
      <span className="max-w-full truncate font-inter text-[20px] font-bold" style={{ color: T.text }}>
        {value}
      </span>
      <span className="mt-0.5 max-w-full truncate text-center font-inter text-[12px]" style={{ color: T.text2 }}>
        {label}
      </span>
    </div>
  );
}

function Vline() {
  return <span aria-hidden className="shrink-0" style={{ width: 1, height: 36, background: T.border, margin: "0 4px" }} />;
}
