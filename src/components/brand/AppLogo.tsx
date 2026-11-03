import { Colors } from "@/lib/colors";
/* eslint-disable @next/next/no-img-element */

export const BrandColors = {
  top: Colors.brandTop,
  bottom: Colors.brandBottom,
  deep: Colors.secondary,
  gradient: `linear-gradient(to bottom, ${Colors.brandTop}, ${Colors.brandBottom})`,
};

/** Logo app bo góc kiểu app icon (~24% cạnh) — port AppLogo. */
export function AppLogo({ size = 48, radius, shadow = true }: { size?: number; radius?: number; shadow?: boolean }) {
  const r = radius ?? size * 0.24;
  return (
    <span
      className="inline-block shrink-0 overflow-hidden"
      style={{
        width: size,
        height: size,
        borderRadius: r,
        boxShadow: shadow ? `0 ${size * 0.12}px ${size * 0.37}px rgba(169,87,215,0.30)` : undefined,
      }}
    >
      <img src="/images/app_logo.png" alt="Snaf" width={size} height={size} style={{ width: size, height: size, objectFit: "cover" }} />
    </span>
  );
}

/** Chữ "Snaf" Fredoka đậm tô gradient — port BrandWordmark. */
export function BrandWordmark({ size = 46 }: { size?: number }) {
  return (
    <span
      className="font-fredoka"
      style={{
        fontSize: size,
        fontWeight: 700,
        letterSpacing: -0.5,
        lineHeight: 1.1,
        background: "linear-gradient(135deg, #8E3FD0, #6C5CE7, #6F8BF2)",
        WebkitBackgroundClip: "text",
        backgroundClip: "text",
        color: "transparent",
      }}
    >
      Snaf
    </span>
  );
}
