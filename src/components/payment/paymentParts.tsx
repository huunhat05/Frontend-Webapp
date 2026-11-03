"use client";

// Widget con của màn chờ thanh toán: mã QR, nhãn ưu đãi, pill đang chờ.

import { useState } from "react";
import { motion } from "motion/react";
import { QRCodeSVG } from "qrcode.react";
import { Icon } from "@/components/icons/Icon";
import { Spinner } from "@/components/neu";
import { TextButton } from "@/components/overlay/NeuDialogShell";
import { ProColors } from "@/components/pro/ProBadge";
import type { CheckoutSession } from "@/lib/api/models";
import { formatVnd } from "@/lib/format";
import { Colors } from "@/lib/colors";

/**
 * Mã QR thật: ưu tiên ảnh [qrImageUrl] của backend; không có thì vẽ chuỗi
 * VietQR [qrPayload]; không có cả hai thì báo lỗi (không bao giờ vẽ QR giả).
 */
export function QrView({ session, size, onRetry }: { session: CheckoutSession; size: number; onRetry: () => void }) {
  const payload = session.qrPayload;
  const url = session.qrImageUrl;
  const [img, setImg] = useState<{ url: string; state: "loading" | "ok" | "error" } | null>(null);

  if (url && url.trim()) {
    const state = img?.url === url ? img.state : "loading";
    if (state === "error") return <QrError size={size} onRetry={onRetry} />;
    return (
      <div className="relative" style={{ width: size, height: size }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={url}
          src={url}
          alt="Mã QR chuyển khoản"
          width={size}
          height={size}
          decoding="async"
          style={{ width: size, height: size, objectFit: "contain", opacity: state === "ok" ? 1 : 0 }}
          ref={(el) => {
            if (el && el.complete && el.naturalWidth > 0 && state === "loading") setImg({ url, state: "ok" });
          }}
          onLoad={() => setImg({ url, state: "ok" })}
          onError={() => setImg({ url, state: "error" })}
        />
        {state === "loading" && (
          <div className="absolute inset-0 flex items-center justify-center">
            <Spinner size={36} color={Colors.primary} stroke={2.5} />
          </div>
        )}
      </div>
    );
  }
  if (payload && payload.trim()) {
    return <QRCodeSVG value={payload} size={size} level="M" marginSize={0} fgColor={ProColors.ink} bgColor={Colors.white} />;
  }
  return <QrError size={size} onRetry={onRetry} />;
}

function QrError({ size, onRetry }: { size: number; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center" style={{ width: size, height: size }}>
      <Icon name="qr_code_2_rounded" size={40} color={ProColors.muted} />
      <p className="mt-2.5 text-center font-inter text-[13px] font-semibold" style={{ color: ProColors.ink }}>
        Không tải được mã QR
      </p>
      <TextButton className="mt-2.5" color={ProColors.violet} onClick={onRetry}>
        <span className="font-bold">Tạo mã mới</span>
      </TextButton>
    </div>
  );
}

/** Nhãn ưu đãi dưới số tiền: giá gốc gạch ngang + % giảm + số tiền tiết kiệm. */
export function DiscountPill({ session: s }: { session: CheckoutSession }) {
  return (
    <div className="mt-2.5 flex justify-center">
      <span
        className="inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 font-inter text-[13px]"
        style={{ padding: "6px 12px", background: Colors.successTint, borderRadius: 12, color: Colors.successInkDeep }}
      >
        <Icon name="local_offer_rounded" size={16} color={Colors.successInkDeep} />
        <span className="font-bold">Đã giảm {s.discountPercent}% lần nạp đầu</span>
        <span>
          · <span className="line-through">{formatVnd(s.originalAmount)}</span> · tiết kiệm{" "}
          {formatVnd(s.originalAmount - s.amount)}
        </span>
      </span>
    </div>
  );
}

export function WaitingPill({ text }: { text: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="inline-flex items-center"
      style={{ padding: "8px 14px", background: "#FFF6E5", borderRadius: 20 }}
    >
      <motion.span
        aria-hidden
        animate={{ opacity: [0.3, 1] }}
        transition={{ duration: 1.1, ease: "linear", repeat: Infinity, repeatType: "reverse" }}
        style={{ width: 8, height: 8, borderRadius: "50%", background: ProColors.amber, display: "block" }}
      />
      <span className="ml-2 font-inter text-[12.5px] font-semibold" style={{ color: Colors.warningInk, fontVariantNumeric: "tabular-nums" }}>
        {text}
      </span>
    </div>
  );
}
