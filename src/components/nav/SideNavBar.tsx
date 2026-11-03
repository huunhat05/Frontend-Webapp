"use client";

// Thanh điều hướng dọc cho màn rộng (≥ 600px) — port SideNavBar. Cùng quy ước
// chỉ số 0..4 với CurvedNavBar. extended (≥ 1024px) hiện nhãn, còn lại chỉ icon.

import { useState } from "react";
import Link from "next/link";
import { NeuButton, NeuSurface } from "@/components/neu";
import { Icon } from "@/components/icons/Icon";
import { AppLogo, BrandWordmark } from "@/components/brand/AppLogo";
import { ProBadge, ProColors, ProIconTile } from "@/components/pro/ProBadge";
import { NeuDepth, NeuTones, withAlpha } from "@/lib/neu";
import { useAuth } from "@/stores/auth";
import { useEntitlements, useProfile } from "@/lib/query";
import { isPro } from "@/lib/api/models";
import { Routes } from "@/lib/routes";
import { NAV_LABELS, NavChatIcon, NavHomeIcon, NavStatsIcon } from "./navIcons";
import { Colors } from "@/lib/colors";

export const SIDE_NAV_EXTENDED_W = 250;
export const SIDE_NAV_COMPACT_W = 92;

const ITEMS = [
  { index: 0, Icon: NavHomeIcon, label: "Trang chủ" },
  { index: 1, Icon: NavStatsIcon, label: "Thống kê" },
  { index: 3, Icon: NavChatIcon, label: "AI Coach" },
] as const;

export function SideNavBar({
  currentIndex,
  onTap,
  extended,
}: {
  currentIndex: number;
  onTap: (i: number) => void;
  extended: boolean;
}) {
  return (
    <aside
      aria-label="Điều hướng chính"
      className="sticky top-0 flex h-dvh shrink-0 flex-col"
      style={{
        width: extended ? SIDE_NAV_EXTENDED_W : SIDE_NAV_COMPACT_W,
        background: NeuTones.mainWhite.base,
        boxShadow: "4px 0 16px rgba(201,190,221,0.2)",
        padding: `24px ${extended ? 18 : 12}px`,
        zIndex: 30,
      }}
    >
      {extended ? (
        <div className="flex items-center gap-3">
          <AppLogo size={44} />
          <BrandWordmark size={30} />
        </div>
      ) : (
        <div className="flex justify-center">
          <AppLogo size={44} />
        </div>
      )}

      <div style={{ height: 28 }} />
      <NeuButton tone="violet" height={52} onClick={() => onTap(2)} aria-label={NAV_LABELS[2]}>
        <Icon name="add_a_photo_rounded" size={22} />
        {extended && <span className="truncate font-baloo text-[16px] font-bold">Chụp món ăn</span>}
      </NeuButton>
      <div style={{ height: 20 }} />

      <ul className="flex flex-col gap-2.5">
        {ITEMS.map((it) => (
          <li key={it.index}>
            <NavItem
              label={it.label}
              selected={currentIndex === it.index}
              extended={extended}
              onClick={() => onTap(it.index)}
              icon={<it.Icon size={32} />}
            />
          </li>
        ))}
      </ul>

      <div className="flex-1" />
      <ProUpsell extended={extended} />
      <UserTile extended={extended} selected={currentIndex === 4} onClick={() => onTap(4)} />
    </aside>
  );
}

function NavItem({
  label,
  selected,
  extended,
  onClick,
  icon,
}: {
  label: string;
  selected: boolean;
  extended: boolean;
  onClick: () => void;
  icon: React.ReactNode;
}) {
  const [hover, setHover] = useState(false);
  const content = (
    <span className={`flex h-full items-center ${extended ? "justify-start" : "justify-center"} gap-3`}>
      {icon}
      {extended && (
        <span
          className="truncate font-baloo text-[16px]"
          style={{ fontWeight: selected ? 700 : 600, color: selected ? NeuTones.violet.onColor : Colors.ink2 }}
        >
          {label}
        </span>
      )}
    </span>
  );
  return (
    <button
      type="button"
      aria-label={label}
      aria-current={selected ? "page" : undefined}
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      className="neu-btn block w-full"
      style={{ cursor: "pointer" }}
    >
      {selected ? (
        <NeuSurface radius={20} depth={NeuDepth.s} inset height={52} style={{ padding: "0 12px" }}>
          {content}
        </NeuSurface>
      ) : (
        <span
          className="block"
          style={{
            height: 52,
            padding: "0 12px",
            borderRadius: 20,
            background: hover ? withAlpha(NeuTones.violet.base, 0.35) : "transparent",
            transition: "background 150ms",
          }}
        >
          {content}
        </span>
      )}
    </button>
  );
}

function UserTile({ extended, selected, onClick }: { extended: boolean; selected: boolean; onClick: () => void }) {
  const email = useAuth((s) => s.email);
  const profile = useProfile();
  const fullName = profile.data?.fullName?.trim();
  const localPart = email?.includes("@") ? email.split("@")[0] : "";
  const displayName = fullName || localPart || "Người dùng Snaf";
  const initial = displayName ? displayName[0].toUpperCase() : "S";

  return (
    <button
      type="button"
      aria-label={NAV_LABELS[4]}
      aria-current={selected ? "page" : undefined}
      onClick={onClick}
      className="neu-btn block w-full"
      style={{ cursor: "pointer" }}
    >
      <NeuSurface radius={22} depth={NeuDepth.s} inset={selected} height={60} style={{ padding: extended ? "0 12px" : 0 }}>
        <span className={`flex h-full items-center ${extended ? "justify-start" : "justify-center"} gap-2.5`}>
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-baloo text-[18px] font-bold text-white"
            style={{ background: `linear-gradient(135deg, ${Colors.primary}, ${Colors.secondary})` }}
          >
            {initial}
          </span>
          {extended && (
            <span className="flex min-w-0 flex-col items-start text-left">
              <span className="w-full truncate font-inter text-[14px] font-semibold text-ink">{displayName}</span>
              {email && <span className="w-full truncate font-inter text-[12px] text-ink-2">{email}</span>}
            </span>
          )}
        </span>
      </NeuSurface>
    </button>
  );
}

/** Ô mời nâng cấp ở đáy sidebar (chỉ gói Free). */
function ProUpsell({ extended }: { extended: boolean }) {
  const { data: e } = useEntitlements();
  if (!e || isPro(e)) return null;
  if (!extended) {
    return (
      <Link href={Routes.pro} title="Nâng cấp Snaf Pro" aria-label="Nâng cấp Snaf Pro" className="mb-3.5 flex justify-center">
        <ProIconTile size={44} />
      </Link>
    );
  }
  const photo = e.photoAnalysis;
  return (
    <Link
      href={Routes.pro}
      className="mb-3.5 block transition-[filter] hover:brightness-[0.98]"
      style={{ background: ProColors.softBg, borderRadius: 20, padding: 14 }}
    >
      <ProBadge fontSize={10} />
      <div className="mt-2 font-baloo text-[15px] font-bold" style={{ color: ProColors.ink }}>
        Nâng cấp Snaf Pro
      </div>
      <div className="font-inter text-[11.5px]" style={{ color: ProColors.muted }}>
        Còn {photo.remaining}/{photo.limit} lượt chụp AI hôm nay
      </div>
    </Link>
  );
}
