"use client";

import { forwardRef, useState } from "react";
import { clsx } from "clsx";
import { clayLedge, clayPaletteFor, ClayPalettes, NeuDepth, withAlpha, type ClayPalette, type NeuToneName } from "@/lib/neu";
import { Spinner } from "./Spinner";
import { Colors } from "@/lib/colors";

export interface ClaySurfaceProps {
  palette: ClayPalette;
  radius: number;
  ledge: number;
  pressed: boolean;
  elevated?: boolean;
  width?: number | string;
  height: number;
  children: React.ReactNode;
}

/**
 * Khối nút clay (port ClayButtonPainter): thân gradient trên→dưới nằm trên gờ
 * đậm; nhấn → thân lún xuống phủ ~75% gờ, bóng đổ thu lại.
 */
export function ClaySurface({ palette: p, radius, ledge, pressed, elevated = true, width, height, children }: ClaySurfaceProps) {
  const bodyH = height - ledge;
  const r = Math.min(radius, bodyH / 2);
  const sink = pressed ? ledge * 0.75 : 0;
  const k = pressed ? 0.35 : 1;
  return (
    <span className="clay-surface" style={{ position: "relative", display: "block", width, height }}>
      {/* Gờ + bóng đổ mềm nhuộm màu gờ */}
      <span
        aria-hidden
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: ledge,
          height: bodyH,
          borderRadius: r,
          background: p.ledge,
          boxShadow: elevated
            ? `0 ${5 * k}px 14px -3px ${withAlpha(p.ledge, (p.filled ? 0.38 : 0.28) * k)}`
            : undefined,
          transition: "box-shadow 160ms ease",
        }}
      />
      {/* Thân */}
      <span
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 0,
          height: bodyH,
          borderRadius: r,
          background: `linear-gradient(to bottom, ${p.top}, ${p.bottom})`,
          boxShadow: [
            `inset 0 2.5px 3.5px ${withAlpha(Colors.white, p.filled ? 0.32 : 0.9)}`,
            `inset 0 -2.5px 4.6px ${withAlpha(p.ledge, p.filled ? 0.3 : 0.14)}`,
            p.border ? `inset 0 0 0 1.5px ${p.border}` : null,
          ]
            .filter(Boolean)
            .join(", "),
          transform: `translateY(${sink}px)`,
          transition: pressed ? "transform 110ms ease-out" : "transform 180ms ease-in",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: p.foreground,
        }}
      >
        {children}
      </span>
    </span>
  );
}

/** Theo dõi trạng thái nhấn bằng pointer (chạm + chuột + bàn phím). */
export function usePress(enabled: boolean) {
  const [pressed, setPressed] = useState(false);
  const on = () => enabled && setPressed(true);
  const off = () => setPressed(false);
  return {
    pressed: enabled && pressed,
    handlers: {
      onPointerDown: on,
      onPointerUp: off,
      onPointerLeave: off,
      onPointerCancel: off,
      onKeyDown: (e: React.KeyboardEvent) => (e.key === " " || e.key === "Enter") && on(),
      onKeyUp: off,
      onBlur: off,
    },
  };
}

export interface NeuButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "onClick"> {
  onClick?: () => void;
  tone?: NeuToneName;
  height?: number;
  width?: number | string;
  depth?: number;
  radius?: number;
  loading?: boolean;
  paddingX?: number;
}

/**
 * Nút claymorphism (port NeuButton). Tone CTA tím/error → nút đặc chữ trắng;
 * tone sáng → thân gần trắng viền cùng sắc. onClick undefined = disabled.
 */
export const NeuButton = forwardRef<HTMLButtonElement, NeuButtonProps>(function NeuButton(
  {
    onClick,
    tone = "authPurple",
    height = 54,
    width = "100%",
    depth = NeuDepth.l,
    radius,
    loading = false,
    paddingX = 16,
    className,
    children,
    disabled,
    type = "button",
    ...rest
  },
  ref,
) {
  const isDisabled = disabled || !onClick;
  const enabled = !isDisabled && !loading;
  const palette = isDisabled ? ClayPalettes.disabled : clayPaletteFor(tone);
  const { pressed, handlers } = usePress(enabled);
  const ledge = clayLedge(depth);

  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      onClick={enabled ? onClick : undefined}
      className={clsx("neu-btn", className)}
      style={{ width, height, cursor: enabled ? "pointer" : isDisabled ? "not-allowed" : "progress" }}
      {...handlers}
      {...rest}
    >
      <ClaySurface
        palette={palette}
        radius={radius ?? height / 2}
        ledge={ledge}
        pressed={pressed}
        elevated={!isDisabled}
        width="100%"
        height={height}
      >
        <span
          className="flex items-center justify-center gap-2 min-w-0"
          style={{ paddingInline: paddingX, width: "100%", color: palette.foreground }}
        >
          {loading ? <Spinner size={22} color={palette.foreground} /> : children}
        </span>
      </ClaySurface>
    </button>
  );
});

export interface NeuIconButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "onClick"> {
  onClick?: () => void;
  tone?: NeuToneName;
  size?: number;
  depth?: number;
  /** Bắt buộc: nút chỉ có icon cần nhãn cho trình đọc màn hình. */
  label: string;
  children: React.ReactNode;
}

/** Nút icon tròn clay (port NeuIconButton): thân tròn cao [size], gờ thêm phía dưới. */
export function NeuIconButton({
  onClick,
  tone = "mainWhite",
  size = 44,
  depth = NeuDepth.m,
  label,
  className,
  children,
  disabled,
  type = "button",
  style,
  ...rest
}: NeuIconButtonProps) {
  const enabled = !disabled && !!onClick;
  const palette = enabled ? clayPaletteFor(tone) : ClayPalettes.disabled;
  const ledge = clayLedge(depth);
  const { pressed, handlers } = usePress(enabled);
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      disabled={!enabled}
      onClick={enabled ? onClick : undefined}
      className={clsx("neu-btn", className)}
      style={{ width: size, height: size + ledge, cursor: enabled ? "pointer" : "not-allowed", ...style }}
      {...handlers}
      {...rest}
    >
      <ClaySurface palette={palette} radius={size / 2} ledge={ledge} pressed={pressed} elevated={enabled} width={size} height={size + ledge}>
        <span className="flex items-center justify-center" style={{ color: palette.foreground }}>
          {children}
        </span>
      </ClaySurface>
    </button>
  );
}
