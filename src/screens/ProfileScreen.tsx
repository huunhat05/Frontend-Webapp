"use client";

// Tab Hồ sơ — port profile_screen.dart. Container < 760px: header gradient
// thu gọn khi cuộn (SliverAppBar 180 → 56, pinned) + danh sách 1 cột. >= 760px:
// bố cục PC 2 cột.

import { useEffect, useRef } from "react";
import Link from "next/link";
import { Icon, type IconName } from "@/components/icons/Icon";
import { PageHeader, BOTTOM_NAV_SPACE } from "@/components/nav/MainShell";
import { NeuButton, NeuCard } from "@/components/neu";
import { NeuDialogShell, TextButton } from "@/components/overlay/NeuDialogShell";
import { showDialog } from "@/components/overlay/overlay";
import { PlanCard } from "@/components/pro/PlanCard";
import { ProBadge } from "@/components/pro/ProBadge";
import { useElementWidth } from "@/components/pro/useElementWidth";
import { ACTIVITY_LABEL, GOAL_LABEL, isPro, type HealthProfile } from "@/lib/api/models";
import { NeuRadius, NeuTones } from "@/lib/neu";
import { useEntitlements, useHomeSummary, useMyReview, useProfile } from "@/lib/query";
import { APP_BUILD, APP_VERSION } from "@/lib/appInfo";
import { showReviewSheet } from "@/components/review/ReviewSheet";
import { Routes } from "@/lib/routes";
import { useBreakpoint } from "@/lib/useBreakpoint";
import { useAuth } from "@/stores/auth";
import { useRouter } from "next/navigation";

const DESKTOP_WIDTH = 760;
const T = { primary: "#4F46E5", secondary: "#7C3AED", text: "#111827", text2: "#6B7280", hint: "#9CA3AF", border: "#E5E7EB", divider: "#F3F4F6", surface: "#F9FAFB" };

const HEADER_EXPANDED = 180;
const HEADER_COLLAPSED = 56;

export function ProfileScreen() {
  const [ref, width] = useElementWidth<HTMLDivElement>();
  const { isWide } = useBreakpoint();
  const router = useRouter();
  const desktop = width >= DESKTOP_WIDTH;
  const review = useMyReview().data;

  const settings: SettingItem[] = [
    { icon: "person_outline_rounded", label: "Chỉnh sửa hồ sơ", onTap: () => router.push(Routes.profileEdit) },
    { icon: "lock_outline_rounded", label: "Đổi mật khẩu", onTap: () => router.push(Routes.profileChangePassword) },
    {
      icon: "star_rounded",
      label: "Đánh giá Snaf",
      trailing: review ? `${review.rating}★` : undefined,
      onTap: () => void showReviewSheet({ mode: "profile" }),
    },
    { icon: "info_outline_rounded", label: "Về Snaf", onTap: showAboutDialog },
  ];

  return (
    <div ref={ref} className="min-h-dvh" style={{ background: "#FFFFFF" }}>
      {width === 0 ? null : desktop ? (
        <div style={{ padding: "28px 32px 40px" }}>
          <PageHeader title="Hồ sơ" subtitle="Tài khoản, gói đang dùng và chỉ số cơ thể của bạn." />
          <div className="mt-6 flex items-start">
            <div className="flex shrink-0 flex-col" style={{ width: 340 }}>
              <IdentityCard />
              <div className="mt-4">
                <StatsRow />
              </div>
              <div className="mt-5">
                <SectionLabel>Tài khoản</SectionLabel>
              </div>
              <div className="mt-2">
                <SettingsGroup items={settings} />
              </div>
              <div className="mt-5">
                <LogoutButton />
              </div>
            </div>
            <div style={{ width: 28 }} />
            <div className="flex min-w-0 flex-1 flex-col">
              <PlanCard />
              <div style={{ height: 24 }} />
              <SectionLabel>Chỉ số cơ thể</SectionLabel>
              <div className="mt-2">
                <BodyCard />
              </div>
            </div>
          </div>
        </div>
      ) : (
        <>
          <CollapsingHeader width={width} />
          <div style={{ padding: `16px 20px ${isWide ? "32px" : BOTTOM_NAV_SPACE}` }}>
            {/* Gói Free/Pro + lượt AI hôm nay */}
            <PlanCard />
            <div style={{ height: 20 }} />
            {/* Chuỗi ngày / kỷ lục / điểm — số thật từ GET /home. */}
            <StatsRow />
            <div style={{ height: 20 }} />
            <SectionLabel>Chỉ số cơ thể</SectionLabel>
            <div className="mt-2">
              <BodyCard />
            </div>
            <div style={{ height: 20 }} />
            <SectionLabel>Tài khoản</SectionLabel>
            <div className="mt-2">
              <SettingsGroup items={settings} />
            </div>
            <div style={{ height: 20 }} />
            <LogoutButton />
          </div>
        </>
      )}
    </div>
  );
}

function LogoutButton() {
  return (
    <NeuButton onClick={showLogoutDialog} tone="error" height={52}>
      <Icon name="logout_rounded" size={20} />
      <span className="font-baloo text-[16px] font-bold">Đăng xuất</span>
    </NeuButton>
  );
}

function showAboutDialog() {
  showDialog((close) => (
    <NeuDialogShell
      icon="restaurant_rounded"
      title="Snaf"
      message={`Phiên bản ${APP_VERSION} (${APP_BUILD})\nChụp món ăn, AI tính calo và dinh dưỡng, theo dõi mục tiêu mỗi ngày.`}
      actions={
        <NeuButton onClick={() => close()} tone="violetPink" height={48}>
          <span className="font-baloo text-[16px] font-bold">Đóng</span>
        </NeuButton>
      }
    />
  ));
}

function showLogoutDialog() {
  showDialog((close) => (
    <NeuDialogShell
      icon="logout_rounded"
      iconTone={NeuTones.errorSoft}
      iconColor="#EF4444"
      title="Đăng xuất?"
      message="Bạn có chắc chắn muốn đăng xuất khỏi tài khoản?"
      actions={
        <>
          <NeuButton
            onClick={() => {
              close();
              void useAuth.getState().logout();
            }}
            tone="error"
            height={48}
          >
            <span className="font-baloo text-[16px] font-bold">Đăng xuất</span>
          </NeuButton>
          <div style={{ height: 4 }} />
          <TextButton className="w-full" color={T.text2} onClick={() => close()}>
            Hủy
          </TextButton>
        </>
      }
    />
  ));
}

/** Tên / email / mục tiêu hiển thị ở đầu trang Hồ sơ. */
function useIdentity() {
  const email = useAuth((s) => s.email);
  const { data: profile } = useProfile();
  const { data: ent } = useEntitlements();
  // Ưu tiên fullName từ hồ sơ sức khỏe; fallback về phần trước @ của email.
  const fullName = profile?.fullName?.trim();
  const localPart = email && email.includes("@") ? email.split("@")[0] : "";
  const name = fullName ? fullName : localPart ? localPart : "Người dùng Snaf";
  return {
    name,
    email: email ? email : "—",
    initial: name ? name[0].toUpperCase() : "S",
    isPro: isPro(ent),
    goalLabel: profile?.goal ? GOAL_LABEL[profile.goal] : null,
  };
}

const GRADIENT_TL_BR = `linear-gradient(130deg, ${T.primary}, ${T.secondary})`;

/** "Danh thiếp" ở cột trái bản PC. */
function IdentityCard() {
  const id = useIdentity();
  return (
    <div className="overflow-hidden" style={{ borderRadius: NeuRadius.card, background: GRADIENT_TL_BR, padding: "28px 20px 20px" }}>
      <div className="flex flex-col items-center">
        <div
          className="flex items-center justify-center rounded-full bg-white font-inter text-[34px] font-bold"
          style={{ width: 84, height: 84, color: T.primary }}
          aria-hidden
        >
          {id.initial}
        </div>
        <div className="mt-3.5 flex max-w-full items-center justify-center">
          <span className="min-w-0 truncate font-baloo text-[22px] font-bold leading-[1.2] text-white">{id.name}</span>
          {id.isPro && (
            <span className="ml-2 shrink-0">
              <ProBadge fontSize={10} />
            </span>
          )}
        </div>
        <div className="mt-0.5 max-w-full truncate font-inter text-[13px]" style={{ color: "rgba(255,255,255,0.8)" }}>
          {id.email}
        </div>
        {id.goalLabel && (
          <div
            className="mt-2.5 font-inter text-[12px] font-semibold text-white"
            style={{ padding: "5px 12px", background: "rgba(255,255,255,0.2)", borderRadius: 10 }}
          >
            Mục tiêu: {id.goalLabel}
          </div>
        )}
        <Link
          href={Routes.profileEdit}
          className="mt-[18px] flex w-full items-center justify-center font-inter text-[14px] font-semibold text-white transition-colors hover:bg-white/25"
          style={{ height: 44, background: "rgba(255,255,255,0.18)", borderRadius: 14 }}
        >
          <Icon name="edit_outlined" size={18} />
          <span className="ml-2">Chỉnh sửa hồ sơ</span>
        </Link>
      </div>
    </div>
  );
}

/**
 * Header mobile thu gọn theo cuộn: cao 180 → 56. Phần đầy đủ (avatar lớn,
 * tên, email, mục tiêu) mờ dần + trôi lên; thanh gọn (avatar nhỏ + tên + nút
 * sửa) hiện dần ở nửa sau — không cắt xén nội dung khi khung co lại.
 */
function CollapsingHeader({ width }: { width: number }) {
  const id = useIdentity();
  const barRef = useRef<HTMLDivElement>(null);
  const fullRef = useRef<HTMLDivElement>(null);
  const compactRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let raf = 0;
    const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
    const apply = () => {
      raf = 0;
      const range = HEADER_EXPANDED - HEADER_COLLAPSED;
      const t = clamp01(window.scrollY / range); // 0 = mở rộng, 1 = thu gọn
      const bar = barRef.current;
      if (bar) {
        bar.style.height = `${HEADER_EXPANDED - range * t}px`;
        bar.style.borderBottomLeftRadius = bar.style.borderBottomRightRadius = `${28 * (1 - t)}px`;
        bar.style.boxShadow = t >= 1 ? "0 6px 18px rgba(76,29,149,0.22)" : "none";
      }
      const full = fullRef.current;
      if (full) {
        full.style.opacity = String(clamp01(1 - t * 1.6));
        full.style.transform = `translateY(${-range * t * 0.35}px) scale(${1 - 0.06 * t})`;
        full.style.visibility = t > 0.65 ? "hidden" : "visible";
      }
      const compact = compactRef.current;
      if (compact) {
        const o = clamp01((t - 0.35) / 0.5);
        compact.style.opacity = String(o);
        compact.style.transform = `translateY(${(1 - o) * 8}px)`;
        compact.style.visibility = o > 0 ? "visible" : "hidden";
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(apply);
    };
    apply();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  // Gradient Flutter topLeft → bottomRight theo đúng đường chéo của hộp.
  const angle = 90 + (Math.atan(HEADER_EXPANDED / width) * 180) / Math.PI;
  const editButton = (size: number) => (
    <Link
      href={Routes.profileEdit}
      aria-label="Chỉnh sửa hồ sơ"
      title="Chỉnh sửa hồ sơ"
      className="flex shrink-0 items-center justify-center transition-colors hover:bg-white/30"
      style={{ width: size, height: size, background: "rgba(255,255,255,0.2)", borderRadius: size / 3.2 }}
    >
      <Icon name="edit_outlined" size={size >= 44 ? 20 : 18} color="#fff" />
    </Link>
  );

  return (
    <>
      <div className="sticky top-0 z-30" style={{ height: HEADER_COLLAPSED }}>
        <div
          ref={barRef}
          className="absolute inset-x-0 top-0 overflow-hidden"
          style={{
            height: HEADER_EXPANDED,
            background: `linear-gradient(${angle}deg, ${T.primary}, ${T.secondary})`,
            borderBottomLeftRadius: 28,
            borderBottomRightRadius: 28,
          }}
        >
          <span
            aria-hidden
            className="absolute rounded-full"
            style={{ top: -40, right: -30, width: 200, height: 200, border: "1.5px solid rgba(255,255,255,0.1)" }}
          />
          <span
            aria-hidden
            className="absolute rounded-full"
            style={{ bottom: -70, left: -40, width: 160, height: 160, background: "rgba(255,255,255,0.06)" }}
          />

          {/* Đầy đủ: căn giữa theo chiều dọc trong 180px */}
          <div
            ref={fullRef}
            className="absolute inset-x-0 top-0 flex items-center"
            style={{ height: HEADER_EXPANDED, padding: "0 20px", transformOrigin: "50% 0", willChange: "transform, opacity" }}
          >
            <div
              className="flex shrink-0 items-center justify-center rounded-full bg-white"
              style={{ width: 76, height: 76, boxShadow: "0 0 0 4px rgba(255,255,255,0.25), 0 8px 20px rgba(49,10,101,0.25)" }}
              aria-hidden
            >
              <span className="font-baloo text-[32px] font-bold" style={{ color: T.primary }}>
                {id.initial}
              </span>
            </div>
            <div className="ml-4 min-w-0 flex-1">
              <div className="flex items-center">
                <span className="min-w-0 truncate font-baloo text-[22px] font-bold leading-[1.2] text-white">{id.name}</span>
                {id.isPro && (
                  <span className="ml-2 shrink-0">
                    <ProBadge fontSize={10} />
                  </span>
                )}
              </div>
              <div className="mt-0.5 truncate font-inter text-[13px]" style={{ color: "rgba(255,255,255,0.8)" }}>
                {id.email}
              </div>
              {id.goalLabel && (
                <div
                  className="mt-2 inline-flex max-w-full items-center font-inter text-[11.5px] font-semibold text-white"
                  style={{ gap: 4, padding: "4px 10px", background: "rgba(255,255,255,0.2)", borderRadius: 999 }}
                >
                  <Icon name="track_changes_rounded" size={13} color="#fff" />
                  <span className="truncate">Mục tiêu: {id.goalLabel}</span>
                </div>
              )}
            </div>
            <div className="ml-3 self-start" style={{ marginTop: 38 }}>
              {editButton(44)}
            </div>
          </div>

          {/* Thu gọn: một hàng trong 56px */}
          <div
            ref={compactRef}
            className="absolute inset-x-0 top-0 flex items-center"
            style={{ height: HEADER_COLLAPSED, padding: "0 16px 0 20px", gap: 10, opacity: 0, visibility: "hidden" }}
          >
            <div className="flex shrink-0 items-center justify-center rounded-full bg-white" style={{ width: 34, height: 34 }} aria-hidden>
              <span className="font-baloo text-[16px] font-bold" style={{ color: T.primary }}>
                {id.initial}
              </span>
            </div>
            <span className="min-w-0 flex-1 truncate font-baloo text-[18px] font-bold text-white">{id.name}</span>
            {id.isPro && <ProBadge fontSize={9} />}
            {editButton(38)}
          </div>
        </div>
      </div>
      <div style={{ height: HEADER_EXPANDED - HEADER_COLLAPSED }} aria-hidden />
    </>
  );
}

function StatsRow() {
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
function BodyCard() {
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

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="font-inter text-[13px] font-semibold" style={{ color: T.text2, letterSpacing: 0.3 }}>
      {children}
    </h2>
  );
}

interface SettingItem {
  icon: IconName;
  label: string;
  /** Chữ nhỏ bên phải (vd số sao đã chấm). */
  trailing?: string;
  onTap: () => void;
}

function SettingsGroup({ items }: { items: SettingItem[] }) {
  // Nhóm cài đặt — neu card trắng r24, hàng cao 56 (ListTile).
  return (
    <NeuCard radius={NeuRadius.listItem} depth={5} padding={0} className="overflow-hidden">
      {items.map((it, i) => (
        <div key={it.label}>
          {i > 0 && <div style={{ height: 1, background: T.divider, marginLeft: 52 }} />}
          <button
            type="button"
            onClick={it.onTap}
            className="neu-btn flex w-full items-center text-left transition-colors hover:bg-black/[0.03]"
            style={{ minHeight: 56, padding: "2px 14px", cursor: "pointer", borderRadius: 0 }}
          >
            <span className="flex shrink-0 items-center justify-center" style={{ width: 36, height: 36, background: T.surface, borderRadius: 10 }}>
              <Icon name={it.icon} size={18} color={T.text} />
            </span>
            <span className="ml-4 min-w-0 flex-1 font-inter text-[14px] font-medium" style={{ color: T.text }}>
              {it.label}
            </span>
            {it.trailing && (
              <span className="mr-1 font-inter text-[13px] font-semibold" style={{ color: "#B45309" }}>
                {it.trailing}
              </span>
            )}
            <Icon name="chevron_right_rounded" size={18} color={T.hint} />
          </button>
        </div>
      ))}
    </NeuCard>
  );
}
