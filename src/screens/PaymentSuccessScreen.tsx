"use client";

// Bước 3/3: thanh toán thành công — port payment_success_screen.dart.

import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import { Icon } from "@/components/icons/Icon";
import { DesktopFrame } from "@/components/nav/MainShell";
import { NeuButton, NeuCard } from "@/components/neu";
import { TextButton } from "@/components/overlay/NeuDialogShell";
import { formatDmy } from "@/components/pro/PlanCard";
import { ProColors, ProIconTile } from "@/components/pro/ProBadge";
import { PRO_HIGHLIGHTS } from "@/components/pro/proFeatures";
import { CheckoutSteps, ProNote, ProPage } from "@/components/pro/ProWidgets";
import { BILLING, type BillingCycle } from "@/lib/api/models";
import { useEntitlements } from "@/lib/query";
import { Routes } from "@/lib/routes";
import { Colors, Alpha } from "@/lib/colors";

export function PaymentSuccessScreen() {
  const router = useRouter();
  const raw = useSearchParams().get("cycle");
  const cycle: BillingCycle | null = raw === "MONTHLY" || raw === "YEARLY" ? raw : null;
  const { data: e } = useEntitlements();
  const until = e?.expiresAt ? formatDmy(new Date(e.expiresAt)) : null;
  const subtitle = [cycle ? BILLING[cycle].label : null, until ? `hiệu lực đến ${until}` : null].filter(Boolean).join(" · ");

  return (
    <DesktopFrame navIndex={-1}>
      <ProPage title="Hoàn tất" showBack={false}>
        {(wide) => (
          <div style={{ padding: "8px 20px 28px" }}>
            <div className="mx-auto flex flex-col" style={{ maxWidth: 520 }}>
              <CheckoutSteps current={2} />
              <div style={{ height: wide ? 40 : 28 }} />
              <div className="flex justify-center">
                <CelebrateBadge />
              </div>
              <h2 className="mt-[22px] text-center font-baloo text-[26px] font-bold leading-[1.2] text-ink">Chào mừng bạn đến Snaf Pro!</h2>
              <p className="mt-2 min-h-[17px] text-center font-inter text-[14px]" style={{ color: ProColors.muted }}>
                {subtitle}
              </p>
              <NeuCard raised radius={24} padding="14px 18px" className="mt-6">
                <div className="font-inter text-[12px] font-bold" style={{ color: ProColors.muted }}>
                  Đã mở khoá
                </div>
                <div className="mt-1.5">
                  {PRO_HIGHLIGHTS.map(([icon, text]) => (
                    <div key={text} className="flex items-center" style={{ padding: "6px 0" }}>
                      <Icon name={icon} size={18} color={ProColors.violet} />
                      <span className="ml-3 min-w-0 flex-1 font-inter text-[13.5px]" style={{ color: ProColors.ink }}>
                        {text}
                      </span>
                      <Icon name="check_circle_rounded" size={18} color={Colors.successInk} />
                    </div>
                  ))}
                </div>
              </NeuCard>
              <div className="mt-6">
                <NeuButton onClick={() => router.replace(Routes.mainHome)} tone="violet" height={54}>
                  <span className="font-baloo text-[16px] font-bold">Bắt đầu dùng Pro</span>
                </NeuButton>
              </div>
              <TextButton className="mt-1.5 w-full" color={ProColors.muted} onClick={() => router.replace(Routes.mainProfile)}>
                Xem gói của tôi
              </TextButton>
              <div className="mt-2">
                <ProNote icon="manage_accounts_outlined" text="Xem hạn dùng và lượt AI hôm nay trong mục Hồ sơ." />
              </div>
            </div>
          </div>
        )}
      </ProPage>
    </DesktopFrame>
  );
}

function CelebrateBadge() {
  return (
    <motion.div
      initial={{ scale: 0.4 }}
      animate={{ scale: 1 }}
      transition={{ type: "spring", stiffness: 180, damping: 9, mass: 1 }}
      className="relative flex items-center justify-center"
      style={{ width: 132, height: 132 }}
    >
      <span className="absolute rounded-full" style={{ width: 132, height: 132, background: "rgba(124,58,237,0.08)" }} />
      <span className="absolute rounded-full" style={{ width: 104, height: 104, background: Alpha.violet12 }} />
      <span className="relative">
        <ProIconTile icon="workspace_premium_rounded" size={76} />
      </span>
    </motion.div>
  );
}
