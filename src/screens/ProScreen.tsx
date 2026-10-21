"use client";

// Trang giới thiệu & chọn gói Pro (bước 1/3) — port pro_screen.dart.
// Web PC (>= 880px): 2 cột. Mobile: 1 cột, thanh CTA dính đáy.

import { useState } from "react";
import { useRouter } from "next/navigation";
import { DesktopFrame } from "@/components/nav/MainShell";
import { NeuButton, NeuCard } from "@/components/neu";
import { formatDmy, wholeDaysUntil } from "@/components/pro/PlanCard";
import { ProColors, ProIconTile } from "@/components/pro/ProBadge";
import { proFeatureRows } from "@/components/pro/proFeatures";
import { QuotaMeter } from "@/components/pro/QuotaMeter";
import {
  CheckoutSteps,
  ExpansionItem,
  PlanOptionCard,
  ProBottomBar,
  ProComparisonTable,
  ProNote,
  ProPage,
  ProSectionTitle,
} from "@/components/pro/ProWidgets";
import { BILLING, isPro, type BillingCycle, type Entitlements } from "@/lib/api/models";
import { formatVnd } from "@/lib/format";
import { useEntitlements } from "@/lib/query";
import { Routes } from "@/lib/routes";

export function ProScreen() {
  const router = useRouter();
  const { data: e } = useEntitlements();
  const [cycle, setCycle] = useState<BillingCycle>("YEARLY");
  const rows = proFeatureRows(e);
  const pro = isPro(e);

  const goContinue = () => router.push(`${Routes.proCheckout}?cycle=${cycle}`);
  const ctaLabel = pro ? "Gia hạn Pro" : "Tiếp tục";

  const plans = <PlanPicker cycle={cycle} onChange={setCycle} />;

  return (
    <DesktopFrame navIndex={-1}>
      <ProPage
        title="Snaf Pro"
        bottomBar={(wide) =>
          wide ? null : (
            <ProBottomBar
              caption={BILLING[cycle].label}
              amount={formatVnd(BILLING[cycle].price)}
              button={
                <NeuButton onClick={goContinue} tone="violet" height={52}>
                  <span className="font-baloo text-[16px] font-bold">{ctaLabel}</span>
                </NeuButton>
              }
            />
          )
        }
      >
        {(wide) => {
          const intro = (
            <div className="flex flex-col">
              <Hero wide={wide} />
              {e && pro && (
                <div className="mt-5">
                  <CurrentProCard e={e} />
                </div>
              )}
              {!wide && (
                <div className="mt-6">
                  <ProSectionTitle>Chọn gói</ProSectionTitle>
                  {plans}
                </div>
              )}
              <div className="mt-6">
                <ProSectionTitle>Free và Pro khác gì?</ProSectionTitle>
                <ProComparisonTable rows={rows} />
              </div>
              {e && !pro && (
                <div className="mt-6">
                  <ProSectionTitle>Hôm nay bạn đã dùng</ProSectionTitle>
                  <UsageCard e={e} />
                </div>
              )}
              <div className="mt-6">
                <ProSectionTitle>Câu hỏi thường gặp</ProSectionTitle>
                <Faq />
              </div>
            </div>
          );

          if (wide) {
            return (
              <div style={{ padding: "12px 32px 40px" }}>
                <div className="mx-auto flex items-start" style={{ maxWidth: 1080 }}>
                  <div className="min-w-0" style={{ flex: 6 }}>
                    {intro}
                  </div>
                  <div style={{ width: 32 }} />
                  {/* Cột phải: thẻ chọn gói + CTA (PC không cần thanh đáy). */}
                  <div className="shrink-0" style={{ width: 410 }}>
                    <NeuCard radius={28} padding={22}>
                      <CheckoutSteps current={0} />
                      <div className="mt-5">
                        <ProSectionTitle>Chọn gói</ProSectionTitle>
                        {plans}
                      </div>
                      <div className="mt-[18px]">
                        <TotalLine cycle={cycle} />
                      </div>
                      <div className="mt-3.5">
                        <NeuButton onClick={goContinue} tone="violet" height={54}>
                          <span className="font-baloo text-[16px] font-bold">
                            {ctaLabel} · {formatVnd(BILLING[cycle].price)}
                          </span>
                        </NeuButton>
                      </div>
                      <div className="mt-2.5">
                        <ProNote icon="lock_outline_rounded" text="Thanh toán qua cổng được cấp phép, Snaf không lưu thông tin thẻ." />
                      </div>
                    </NeuCard>
                  </div>
                </div>
              </div>
            );
          }
          return <div style={{ padding: "8px 20px 28px" }}>{intro}</div>;
        }}
      </ProPage>
    </DesktopFrame>
  );
}

function Hero({ wide }: { wide: boolean }) {
  const fontSize = wide ? 34 : 28;
  return (
    <div className="flex flex-col" style={{ alignItems: wide ? "flex-start" : "center", textAlign: wide ? "left" : "center" }}>
      <div style={{ height: 8 }} />
      <ProIconTile size={wide ? 72 : 64} />
      <h2 className="mt-4 font-baloo font-bold" style={{ fontSize, lineHeight: 1.2, color: "#111827" }}>
        Ăn uống khoa học
        <br />
        <span
          style={{
            display: "inline-block",
            background: ProColors.gradient,
            backgroundSize: "360px 40px",
            backgroundRepeat: "no-repeat",
            WebkitBackgroundClip: "text",
            backgroundClip: "text",
            color: "transparent",
            WebkitTextFillColor: "transparent",
          }}
        >
          cùng AI không giới hạn
        </span>
      </h2>
      <p className="mt-2.5 font-inter text-[14.5px] leading-[1.55]" style={{ color: ProColors.muted }}>
        Chụp mọi bữa ăn, hỏi AI Coach thoải mái và xem lại toàn bộ hành trình của bạn.
      </p>
    </div>
  );
}

function PlanPicker({ cycle, onChange }: { cycle: BillingCycle; onChange: (c: BillingCycle) => void }) {
  return (
    <div role="radiogroup" aria-label="Chọn gói" className="flex flex-col" style={{ gap: 12 }}>
      {(["YEARLY", "MONTHLY"] as const).map((c) => (
        <PlanOptionCard key={c} cycle={c} selected={c === cycle} onTap={() => onChange(c)} />
      ))}
    </div>
  );
}

function TotalLine({ cycle }: { cycle: BillingCycle }) {
  return (
    <div className="flex items-center">
      <span className="min-w-0 flex-1 font-inter text-[13px]" style={{ color: ProColors.muted }}>
        Tổng thanh toán
      </span>
      <span className="font-baloo text-[22px] font-extrabold" style={{ color: ProColors.ink }}>
        {formatVnd(BILLING[cycle].price)}
      </span>
    </div>
  );
}

function CurrentProCard({ e }: { e: Entitlements }) {
  const exp = e.expiresAt ? new Date(e.expiresAt) : null;
  const until = exp ? formatDmy(exp) : "—";
  const daysLeft = exp ? wholeDaysUntil(exp) : null;
  return (
    <div
      className="flex items-center"
      style={{
        padding: 18,
        background: "linear-gradient(to right, #F3ECFF, #FFF4E6)",
        borderRadius: 22,
        border: "1px solid #E4D6FA",
      }}
    >
      <ProIconTile icon="workspace_premium_rounded" size={46} />
      <div className="ml-3.5 min-w-0 flex-1">
        <div className="font-baloo text-[17px] font-bold" style={{ color: ProColors.ink }}>
          Bạn đang là thành viên Pro
        </div>
        <div className="font-inter text-[12.5px]" style={{ color: ProColors.muted }}>
          Hiệu lực đến {until}
          {daysLeft != null ? ` · còn ${daysLeft + 1} ngày` : ""}
        </div>
      </div>
    </div>
  );
}

function UsageCard({ e }: { e: Entitlements }) {
  return (
    <NeuCard radius={24} depth={5} padding={18}>
      <QuotaMeter icon="photo_camera_rounded" label="Chụp ảnh AI" quota={e.photoAnalysis} />
      <div className="mt-3.5">
        <QuotaMeter icon="restaurant_menu_rounded" label="Gợi ý món" quota={e.suggestion} />
      </div>
      <div className="mt-3.5">
        <QuotaMeter icon="forum_rounded" label="AI Coach" quota={e.coach} />
      </div>
    </NeuCard>
  );
}

const FAQ_ITEMS: [string, string][] = [
  [
    "Huỷ gói thế nào?",
    "Chuyển khoản/ví: gói không tự gia hạn, hết hạn thì tự về Free. Google Play/App Store: huỷ trong mục Gói đăng ký của store, vẫn dùng Pro tới hết kỳ đã trả.",
  ],
  [
    "Hết Pro thì dữ liệu có mất không?",
    "Không. Toàn bộ nhật ký vẫn được giữ, chỉ là gói Free xem được 30 ngày gần nhất. Nâng cấp lại là xem được hết.",
  ],
  [
    "Pro có giới hạn không?",
    "Có một mức trần cao (30 ảnh, 20 gợi ý, 20 câu hỏi Coach mỗi ngày) để chống lạm dụng. Người dùng bình thường gần như không chạm tới.",
  ],
];

function Faq() {
  return (
    <NeuCard radius={24} depth={5} padding="4px 0">
      {FAQ_ITEMS.map(([q, a]) => (
        <ExpansionItem key={q} title={q}>
          <p className="font-inter text-[13px] leading-[1.5]" style={{ color: ProColors.muted }}>
            {a}
          </p>
        </ExpansionItem>
      ))}
    </NeuCard>
  );
}

