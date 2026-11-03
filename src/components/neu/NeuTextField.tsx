"use client";

import { forwardRef, useState } from "react";
import { lerpColor, NeuColors, NeuTones, shadowPair } from "@/lib/neu";
import { Icon, type IconName } from "@/components/icons/Icon";
import { NeuSurface } from "./NeuSurface";
import { ErrorShake, NeuFieldError } from "./NeuFieldError";
import { Colors } from "@/lib/colors";

export interface NeuInsetShellProps {
  children: React.ReactNode;
  /** null = co giãn theo nội dung (ô chat nhiều dòng) — nên truyền [radius]. */
  height?: number | null;
  radius?: number;
  focused?: boolean;
  hasError?: boolean;
  /** true = nền màn chính (F4F2F8), false = nền sheet auth (EEE6F6). */
  main?: boolean;
  padding?: string | number;
  fill?: string;
  className?: string;
}

/** Vỏ input luôn lõm; focus → lõm sâu hơn; lỗi → bóng ngả đỏ (port NeuInsetShell). */
export function NeuInsetShell({
  children,
  height = 52,
  radius,
  focused = false,
  hasError = false,
  main = false,
  padding = 0,
  fill,
  className,
}: NeuInsetShellProps) {
  const base = fill ?? (main ? NeuTones.mainWhite.base : NeuTones.authWhite.base);
  const darkShadow = hasError ? lerpColor(hslToHex(shadowPair(base).dark), NeuColors.errorRing, 0.55) : undefined;
  return (
    <NeuSurface
      tone={{ base, onColor: Colors.ink }}
      radius={radius ?? (height ?? 52) / 2}
      depth={focused ? 6 : 4.5}
      inset
      darkShadow={darkShadow}
      height={height ?? undefined}
      className={className}
      style={{ padding, transition: "box-shadow 150ms ease" }}
    >
      {children}
    </NeuSurface>
  );
}

// shadowPair trả hsl(); lerpColor cần hex → đổi nhanh qua canvas-free công thức.
function hslToHex(hsl: string): string {
  const m = hsl.match(/hsl\(([\d.]+) ([\d.]+)% ([\d.]+)%/);
  if (!m) return Colors.black;
  const h = Number(m[1]),
    s = Number(m[2]) / 100,
    l = Number(m[3]) / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const hex = (x: number) => Math.round(x * 255).toString(16).padStart(2, "0");
  return `#${hex(f(0))}${hex(f(8))}${hex(f(4))}`;
}

export interface NeuTextFieldProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "height" | "prefix"> {
  hint: string;
  error?: string | null;
  height?: number;
  main?: boolean;
  prefixIcon?: React.ReactNode;
  suffixIcon?: React.ReactNode;
  horizontalPadding?: number;
  /** Nhãn cho trình đọc màn hình (mặc định dùng hint). */
  label?: string;
  /** font-family cho bong bóng lỗi (vd auth dùng Baloo Bhai 2). */
  errorFontFamily?: string;
}

/** Ô nhập neu lõm, lỗi hiển thị NGOÀI khối (port NeuTextField). */
export const NeuTextField = forwardRef<HTMLInputElement, NeuTextFieldProps>(function NeuTextField(
  { hint, error, height = 52, main = false, prefixIcon, suffixIcon, horizontalPadding = 22, label, errorFontFamily, onFocus, onBlur, style, className, ...rest },
  ref,
) {
  const [focused, setFocused] = useState(false);
  const hasError = !!error;
  return (
    <div className={className}>
      <ErrorShake error={error}>
        <NeuInsetShell height={height} focused={focused} hasError={hasError} main={main}>
          <div className="flex h-full items-center">
            {prefixIcon && <span className="flex shrink-0 pl-3.5">{prefixIcon}</span>}
            <input
              ref={ref}
              placeholder={hint}
              aria-label={label ?? hint}
              aria-invalid={hasError || undefined}
              className="neu-input min-w-0 flex-1 bg-transparent outline-none"
              style={{
                caretColor: main ? NeuColors.focusMain : NeuColors.focusAuth,
                paddingLeft: prefixIcon ? 10 : horizontalPadding,
                paddingRight: suffixIcon ? (horizontalPadding > 12 ? 0 : 4) : horizontalPadding,
                height: "100%",
                ...style,
              }}
              onFocus={(e) => {
                setFocused(true);
                onFocus?.(e);
              }}
              onBlur={(e) => {
                setFocused(false);
                onBlur?.(e);
              }}
              {...rest}
            />
            {suffixIcon && (
              <span className="flex shrink-0" style={{ paddingRight: horizontalPadding > 12 ? 4 : horizontalPadding }}>
                {suffixIcon}
              </span>
            )}
          </div>
        </NeuInsetShell>
      </ErrorShake>
      <NeuFieldError message={error} fontFamily={errorFontFamily} />
    </div>
  );
});

export interface NeuTapFieldProps {
  text: string;
  isPlaceholder: boolean;
  onClick: () => void;
  icon?: IconName;
  error?: string | null;
  height?: number;
  main?: boolean;
  textStyle?: React.CSSProperties;
  hintStyle?: React.CSSProperties;
  label?: string;
}

/** Ô chỉ đọc, bấm để chọn (vd ngày sinh) — cùng vỏ lõm. */
export function NeuTapField({
  text,
  isPlaceholder,
  onClick,
  icon = "calendar_today_outlined",
  error,
  height = 52,
  main = false,
  textStyle,
  hintStyle,
  label,
}: NeuTapFieldProps) {
  return (
    <div>
      <ErrorShake error={error}>
        <button type="button" onClick={onClick} aria-label={label} className="neu-btn block w-full text-left" style={{ cursor: "pointer" }}>
          <NeuInsetShell height={height} hasError={!!error} main={main} padding="0 22px">
            <span className="flex h-full items-center gap-2">
              <span className="min-w-0 flex-1 truncate" style={isPlaceholder ? hintStyle : textStyle}>
                {text}
              </span>
              <Icon name={icon} size={20} color={NeuColors.hint} />
            </span>
          </NeuInsetShell>
        </button>
      </ErrorShake>
      <NeuFieldError message={error} />
    </div>
  );
}

/** Nút hiện/ẩn mật khẩu dùng làm suffixIcon. */
export function PasswordToggle({ visible, onToggle }: { visible: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={visible ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
      className="flex h-11 w-11 items-center justify-center rounded-full"
      style={{ color: NeuColors.hint, cursor: "pointer" }}
    >
      <Icon name={visible ? "visibility_off_outlined" : "visibility_outlined"} size={22} />
    </button>
  );
}
