"use client";

// Paywall (port paywall_sheet.dart): bottom sheet trên mobile, dialog giữa màn
// trên màn rộng. Gọi: showPaywall("photoLimit") hoặc paywallReasonFromError(code).

import { NeuButton, NeuCard } from "@/components/neu";
import { Icon, type IconName } from "@/components/icons/Icon";
import { showDialog, showSheet, SheetHandle } from "@/components/overlay/overlay";
import { TextButton } from "@/components/overlay/NeuDialogShell";
import { NeuDepth, NeuTones } from "@/lib/neu";
import { perMonth } from "@/lib/api/models";
import { formatVnd } from "@/lib/format";
import { Routes } from "@/lib/routes";
import { BREAKPOINT_TABLET } from "@/lib/useBreakpoint";
import { PRO_HIGHLIGHTS } from "./proFeatures";
import { ProBadge, ProColors, ProIconTile } from "./ProBadge";

export const PAYWALL_REASONS = {
  photoLimit: {
    icon: "photo_camera_rounded",
    title: "Hết lượt chụp AI hôm nay",
    message: "Lượt miễn phí làm mới lúc 0h. Lên Pro để chụp thoải mái cả bữa phụ và chụp lại khi cần.",
  },
  suggestionLimit: {
    icon: "restaurant_menu_rounded",
    title: "Hết lượt gợi ý món hôm nay",
    message: "Pro cho bạn tới 20 lần gợi ý mỗi ngày để chọn món hợp khẩu vị.",
  },
  coachLimit: {
    icon: "forum_rounded",
    title: "Hết lượt hỏi AI Coach hôm nay",
    message: "Pro cho bạn tới 20 câu hỏi mỗi ngày với AI Coach.",
  },
  history: {
    icon: "history_rounded",
    title: "Ngày này nằm ngoài 30 ngày gần nhất",
    message: "Gói Free xem được 30 ngày gần nhất. Lên Pro để xem lại toàn bộ hành trình ăn uống.",
  },
  coachHistory: {
    icon: "chat_bubble_outline_rounded",
    title: "Tin nhắn cũ hơn 7 ngày đã ẩn",
    message: "Lên Pro để xem lại toàn bộ lịch sử trò chuyện với AI Coach.",
  },
  general: {
    icon: "auto_awesome_rounded",
    title: "Mở khoá Snaf Pro",
    message: "Ăn uống khoa học dễ hơn với AI không giới hạn khắt khe.",
  },
} as const satisfies Record<string, { icon: IconName; title: string; message: string }>;

export type PaywallReason = keyof typeof PAYWALL_REASONS;

export function paywallReasonFromError(code: string): PaywallReason | null {
  switch (code) {
    case "ai_daily_limit_exceeded":
      return "photoLimit";
    case "ai_suggestion_limit_exceeded":
      return "suggestionLimit";
    case "ai_coach_limit_exceeded":
      return "coachLimit";
    case "pro_required":
      return "history";
    default:
      return null;
  }
}

let open = false;

/**
 * Mở paywall. [navigate] = router.push của trang gọi (để mở /pro).
 * Chặn mở chồng khi bấm nhanh hoặc 2 lỗi 429 liền nhau.
 */
export async function showPaywall(reason: PaywallReason, navigate: (href: string) => void) {
  if (open) return;
  open = true;
  try {
    const wide = window.innerWidth >= BREAKPOINT_TABLET;
    const goPlans = await (wide
      ? showDialog<boolean>((close) => <PaywallBody reason={reason} dialog onClose={close} />, {
          maxWidth: 440,
          barrierColor: "rgba(43,36,64,0.4)",
        })
      : showSheet<boolean>((close) => <PaywallBody reason={reason} dialog={false} onClose={close} />, { bare: true }));
    if (goPlans) navigate(Routes.pro);
  } finally {
    open = false;
  }
}

function PaywallBody({ reason, dialog, onClose }: { reason: PaywallReason; dialog: boolean; onClose: (goPlans?: boolean) => void }) {
  const r = PAYWALL_REASONS[reason];
  return (
    <div
      className="overflow-y-auto"
      style={{
        background: NeuTones.mainWhite.base,
        borderRadius: dialog ? 28 : "28px 28px 0 0",
        boxShadow: "0 10px 30px rgba(43,36,64,0.2)",
        padding: dialog ? "28px 24px 20px" : "12px 24px calc(20px + env(safe-area-inset-bottom))",
      }}
    >
      {!dialog && <SheetHandle className="mb-5" />}
      <div className="flex justify-center">
        <span className="relative">
          <ProIconTile icon={r.icon} size={64} />
          <span className="absolute" style={{ right: -14, top: -8 }}>
            <ProBadge fontSize={10} />
          </span>
        </span>
      </div>
      <h2 className="mt-[18px] text-center font-baloo text-[20px] font-bold leading-[1.25] text-ink">{r.title}</h2>
      <p className="mt-1.5 text-center font-inter text-[13.5px] leading-[1.5]" style={{ color: ProColors.muted }}>
        {r.message}
      </p>
      <NeuCard radius={20} depth={NeuDepth.s} padding="14px 16px" className="mt-5">
        {PRO_HIGHLIGHTS.map(([icon, text]) => (
          <div key={text} className="flex items-center gap-3 py-[5px]">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center" style={{ background: ProColors.softBg, borderRadius: 9 }}>
              <Icon name={icon} size={16} color={ProColors.violet} />
            </span>
            <span className="font-inter text-[13.5px] font-medium" style={{ color: ProColors.ink }}>
              {text}
            </span>
          </div>
        ))}
      </NeuCard>
      <p className="mt-4 text-center font-inter text-[13px]">
        <span style={{ color: ProColors.muted }}>Chỉ từ </span>
        <span className="font-bold" style={{ color: ProColors.ink }}>
          {formatVnd(perMonth("YEARLY"))}/tháng
        </span>
        <span style={{ color: ProColors.muted }}> · huỷ bất cứ lúc nào</span>
      </p>
      <div className="mt-3.5">
        <NeuButton tone="violet" height={52} onClick={() => onClose(true)}>
          <span className="font-baloo text-[16px] font-bold">Xem các gói Pro</span>
        </NeuButton>
      </div>
      <div className="mt-1.5 flex">
        <TextButton className="flex-1" color={ProColors.muted} onClick={() => onClose(false)}>
          Để sau
        </TextButton>
      </div>
    </div>
  );
}
