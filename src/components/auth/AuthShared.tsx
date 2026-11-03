"use client";

// Phần dùng chung của các màn auth: nền hero + header (auth_hero.dart), vỏ sheet
// form, ô nhập dạng viên thuốc, vạch "Hoặc ... với", đếm ngược gửi lại mã.

import { useEffect, useState } from "react";
import { BrandColors } from "@/components/brand/AppLogo";
import { SparkleField } from "@/components/brand/BrandBackdrop";
import { NeuTextField, type NeuTextFieldProps } from "@/components/neu";
import { NeuRadius, NeuColors } from "@/lib/neu";
import { SafeArea, useAuthCompact } from "./AuthFrame";
import { Colors, Alpha } from "@/lib/colors";

/* eslint-disable @next/next/no-img-element */

/** Style Baloo Bhai 2 (GoogleFonts.balooBhai2) với letterSpacing tính bằng px. */
export function bhai(size: number, weight: number, color: string, letterSpacing: number, extra?: React.CSSProperties): React.CSSProperties {
  return {
    fontFamily: "var(--font-baloo-bhai)",
    fontSize: size,
    fontWeight: weight,
    color,
    letterSpacing: `${letterSpacing}px`,
    ...extra,
  };
}

export const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
/** Ít nhất 1 chữ thường, 1 chữ hoa, 1 chữ số. */
export const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/;

/** Nút submit trong <form>: onSubmit của form lo việc gửi, onClick chỉ để nút không bị coi là disabled. */
export const NOOP = () => {};

export const GENERIC_ERROR = "Có lỗi xảy ra, vui lòng thử lại.";

// ── Nền hero ────────────────────────────────────────────────────────────────

/** Nền gradient thương hiệu: gradient logo, sao 4 cánh, logo trắng mờ ở góc phải. */
export function AuthHeroBackground({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative h-full overflow-hidden" style={{ background: BrandColors.gradient }}>
      <SparkleField color={Colors.white} opacity={0.5} />
      <div aria-hidden className="pointer-events-none absolute" style={{ right: -36, top: 24, opacity: 0.12, transform: "rotate(0.18rad)" }}>
        <img src="/images/logo_mark_white.png" alt="" width={170} height={179} style={{ width: 170, height: "auto" }} />
      </div>
      <div className="relative h-full">{children}</div>
    </div>
  );
}

/** Phần đầu căn giữa: logo trắng + tiêu đề + mô tả. */
export function AuthHeroHeader({ title, subtitle }: { title: string; subtitle: string }) {
  const compact = useAuthCompact();
  return (
    <div className="flex w-full flex-col items-center" style={{ padding: `${compact ? 14 : 28}px 26px ${compact ? 20 : 30}px` }}>
      <img
        src="/images/logo_mark_white.png"
        alt=""
        width={66}
        height={70}
        style={{ height: compact ? 54 : 70, width: "auto" }}
      />
      <div style={{ height: compact ? 10 : 16 }} />
      <h1 className="text-center" style={bhai(compact ? 28 : 32, 700, Colors.white, -0.3, { lineHeight: 1.1 })}>
        {title}
      </h1>
      <p className="whitespace-pre-line text-center" style={{ ...bhai(16, 500, "rgba(255,255,255,0.88)", 0), marginTop: 6, lineHeight: 1.35 }}>
        {subtitle}
      </p>
    </div>
  );
}

// ── Sheet form ──────────────────────────────────────────────────────────────

const sheetStyle: React.CSSProperties = {
  background: NeuColors.authSheetBg,
  borderRadius: `${NeuRadius.authSheet}px ${NeuRadius.authSheet}px 0 0`,
  boxShadow: "0 -6px 20px -4px rgba(201,190,221,0.165)",
};

/** Bố cục cuộn được: header + sheet lấp phần còn lại (màn login/signup). */
export function AuthScrollLayout({ header, children, bottomPadding }: { header: React.ReactNode; children: React.ReactNode; bottomPadding: number }) {
  const compact = useAuthCompact();
  return (
    <SafeArea>
      <div className="h-full overflow-y-auto overscroll-contain">
        <div className="flex min-h-full flex-col items-center">
          {header}
          <div className="w-full flex-1" style={{ ...sheetStyle, padding: `${compact ? 24 : 36}px 26px ${bottomPadding}px` }}>
            {children}
          </div>
        </div>
      </div>
    </SafeArea>
  );
}

/** Bố cục header + sheet tự cuộn bên trong (otp / quên / đặt lại mật khẩu). */
export function AuthSheetLayout({ header, children }: { header: React.ReactNode; children: React.ReactNode }) {
  const compact = useAuthCompact();
  return (
    <SafeArea>
      <div className="flex h-full flex-col items-center">
        {header}
        <div className="min-h-0 w-full flex-1 overflow-y-auto overscroll-contain" style={sheetStyle}>
          {/* Padding nằm BÊN TRONG vùng cuộn để bóng neu không bị cắt ở mép. */}
          <div style={{ padding: `${compact ? 24 : 36}px 26px 34px` }}>{children}</div>
        </div>
      </div>
    </SafeArea>
  );
}

// ── Ô nhập / nút chữ ────────────────────────────────────────────────────────

// Baloo Bhai 2 có ascent lớn → trình duyệt đặt chữ trong <input> cao hơn
// Flutter ~4px; đệm trên 8px kéo tâm chữ xuống đúng chỗ.
export const pillInputStyle = bhai(18, 500, Colors.black, -0.18, { paddingTop: 8 });

/** Ô nhập neu lõm dạng viên thuốc (Baloo Bhai 2 18). */
export function PillField(props: NeuTextFieldProps) {
  return (
    <NeuTextField
      height={52}
      errorFontFamily="var(--font-baloo-bhai)"
      {...props}
      style={{ ...pillInputStyle, ...props.style }}
    />
  );
}

/** Chữ bấm được (GestureDetector + Text) nhưng vẫn đủ vùng chạm 44px. */
export function TextLink({
  children,
  onClick,
  style,
  disabled,
  className,
  padded,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  style: React.CSSProperties;
  disabled?: boolean;
  className?: string;
  /** true = có sẵn padding 12×8 như bản Flutter (Padding quanh Text). */
  padded?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={className}
      style={{
        ...style,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        verticalAlign: "middle",
        cursor: disabled ? "default" : "pointer",
        minHeight: 44,
        minWidth: 44,
        padding: padded ? "8px 12px" : "0 4px",
        margin: padded ? 0 : "-12px 0",
      }}
    >
      {children}
    </button>
  );
}

/** Vạch "— Hoặc ... với —". */
export function OrDivider({ label }: { label: string }) {
  return (
    <div className="flex items-center">
      <div className="flex-1" style={{ height: 1.5, background: `linear-gradient(to right, transparent, ${Alpha.black26})` }} />
      <span style={{ ...bhai(17, 700, Alpha.black54, -0.17), padding: "0 12px" }}>{label}</span>
      <div className="flex-1" style={{ height: 1.5, background: `linear-gradient(to right, ${Alpha.black26}, transparent)` }} />
    </div>
  );
}

/** Đếm ngược cho nút "Gửi lại mã" (giây). */
export function useCooldown(): { remaining: number; start: (seconds: number) => void } {
  const [remaining, setRemaining] = useState(0);
  useEffect(() => {
    if (remaining <= 0) return;
    const id = setTimeout(() => setRemaining((r) => r - 1), 1000);
    return () => clearTimeout(id);
  }, [remaining]);
  return { remaining, start: setRemaining };
}

/** Dòng "Gửi lại mã" với đếm ngược (verify OTP / đặt lại mật khẩu). */
export function ResendRow({ isLoading, cooldownRemaining, onResend }: { isLoading: boolean; cooldownRemaining: number; onResend: () => void }) {
  const inCooldown = cooldownRemaining > 0;
  const disabled = isLoading || inCooldown;
  const label = inCooldown ? `Gửi lại mã (${cooldownRemaining}s)` : isLoading ? "Đang gửi..." : "Gửi lại mã";
  return (
    <TextLink padded disabled={disabled} onClick={onResend} style={bhai(14, 500, disabled ? "#9A9A9A" : Colors.violetInk, -0.14)}>
      {label}
    </TextLink>
  );
}

/** Chữ trong nút submit tím (màu chữ do nút đặc ép thành trắng). */
export function submitLabelStyle(): React.CSSProperties {
  return bhai(19, 700, "currentColor", -0.19);
}
