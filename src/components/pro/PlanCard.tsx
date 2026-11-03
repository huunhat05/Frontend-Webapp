"use client";

// Thẻ gói hiện tại ở tab Hồ sơ (port plan_card.dart): Free → lượt AI hôm nay +
// nút nâng cấp; Pro → hạn dùng + nút quản lý gói. Ẩn khi chưa tải được gói.

import Link from "next/link";
import { Icon } from "@/components/icons/Icon";
import { NeuCard } from "@/components/neu";
import { NeuRadius } from "@/lib/neu";
import { isPro, type Entitlements } from "@/lib/api/models";
import { useEntitlements } from "@/lib/query";
import { Routes } from "@/lib/routes";
import { ProColors, ProIconTile } from "./ProBadge";
import { QuotaMeter } from "./QuotaMeter";
import { Colors, Alpha } from "@/lib/colors";

const pad = (n: number) => String(n).padStart(2, "0");

/** dd/MM/yyyy theo giờ máy. */
export const formatDmy = (d: Date) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;

/** Duration.inDays (cắt về 0) của (hạn − bây giờ). */
export const wholeDaysUntil = (d: Date) => Math.trunc((d.getTime() - Date.now()) / 86400000);

export function PlanCard() {
  const { data: e } = useEntitlements();
  if (!e) return null;
  return isPro(e) ? <ProPlan e={e} /> : <FreePlan e={e} />;
}

function FreePlan({ e }: { e: Entitlements }) {
  return (
    <NeuCard raised radius={NeuRadius.listItem} depth={5} padding={18}>
      <div className="flex items-center">
        <span className="font-baloo text-[18px] font-bold" style={{ color: ProColors.ink }}>
          Gói Free
        </span>
        <span className="ml-2 font-inter text-[12.5px]" style={{ color: ProColors.muted }}>
          · lượt AI hôm nay
        </span>
      </div>
      <div className="mt-3.5">
        <QuotaMeter icon="photo_camera_rounded" label="Chụp ảnh AI" quota={e.photoAnalysis} />
      </div>
      <div className="mt-3">
        <QuotaMeter icon="restaurant_menu_rounded" label="Gợi ý món" quota={e.suggestion} />
      </div>
      <div className="mt-3">
        <QuotaMeter icon="forum_rounded" label="AI Coach" quota={e.coach} />
      </div>
      <div className="mt-4">
        <UpgradeButton label="Nâng cấp Snaf Pro" />
      </div>
    </NeuCard>
  );
}

function UpgradeButton({ label }: { label: string }) {
  return (
    <Link
      href={Routes.pro}
      className="flex items-center justify-center transition-[filter] hover:brightness-105"
      style={{
        height: 50,
        background: ProColors.gradient,
        borderRadius: 26,
        boxShadow: `0 6px 14px ${Alpha.purple20}`,
      }}
    >
      <Icon name="auto_awesome_rounded" size={18} color={Colors.white} />
      <span className="ml-2 min-w-0 truncate font-baloo text-[16px] font-bold text-white">{label}</span>
    </Link>
  );
}

function ProPlan({ e }: { e: Entitlements }) {
  const exp = e.expiresAt ? new Date(e.expiresAt) : null;
  const until = exp ? formatDmy(exp) : "—";
  const daysLeft = exp ? wholeDaysUntil(exp) + 1 : null;
  const expiringSoon = daysLeft != null && daysLeft <= 7;
  return (
    <Link
      href={Routes.pro}
      className="flex items-center transition-[filter] hover:brightness-[0.98]"
      style={{
        padding: 18,
        background: `linear-gradient(to right, ${Colors.violetTintLight}, ${Colors.warmTint})`,
        borderRadius: NeuRadius.listItem,
        border: `1px solid ${Colors.violetBorder}`,
      }}
    >
      <ProIconTile icon="workspace_premium_rounded" size={46} />
      <div className="ml-3.5 min-w-0 flex-1">
        <div className="font-baloo text-[18px] font-bold" style={{ color: ProColors.ink }}>
          Snaf Pro
        </div>
        <div
          className="font-inter text-[12.5px]"
          style={{ color: expiringSoon ? Colors.amber700 : ProColors.muted, fontWeight: expiringSoon ? 600 : 400 }}
        >
          {expiringSoon ? `Còn ${daysLeft} ngày · hết hạn ${until}` : `Hiệu lực đến ${until}`}
        </div>
      </div>
      <span className="font-inter text-[13px] font-bold" style={{ color: ProColors.violet }}>
        {expiringSoon ? "Gia hạn" : "Chi tiết"}
      </span>
      <Icon name="chevron_right_rounded" size={24} color={ProColors.violet} />
    </Link>
  );
}
