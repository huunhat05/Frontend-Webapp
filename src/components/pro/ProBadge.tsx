import { Icon, type IconName } from "@/components/icons/Icon";
import { Colors, Alpha } from "@/lib/colors";

/** Màu nhấn riêng của Pro (port ProColors) — chỉ dùng cho điểm nhấn nhỏ. */
export const ProColors = {
  violet: Colors.secondary,
  amber: Colors.warning,
  ink: Colors.plumInk,
  muted: Colors.plumMuted,
  gradient: `linear-gradient(135deg, ${Colors.violet500} 0%, ${Colors.pink500} 55%, ${Colors.warning} 100%)`,
  softBg: "#F6F0FF",
};

/** Nhãn "PRO" nhỏ cạnh tên/tiêu đề. */
export function ProBadge({ fontSize = 11, label = "PRO" }: { fontSize?: number; label?: string }) {
  return (
    <span
      className="inline-flex items-center"
      style={{
        padding: `${fontSize * 0.22}px ${fontSize * 0.7}px`,
        background: ProColors.gradient,
        borderRadius: fontSize,
        boxShadow: `0 3px 8px ${Alpha.purple20}`,
        gap: fontSize * 0.3,
      }}
    >
      <Icon name="auto_awesome_rounded" size={fontSize + 1} color={Colors.white} />
      <span className="font-baloo" style={{ fontSize, fontWeight: 800, color: Colors.white, lineHeight: 1.2, letterSpacing: 0.6 }}>
        {label}
      </span>
    </span>
  );
}

/** Ô icon gradient Pro (hero của paywall / trang Pro). */
export function ProIconTile({ icon = "auto_awesome_rounded", size = 64 }: { icon?: IconName; size?: number }) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center"
      style={{
        width: size,
        height: size,
        background: ProColors.gradient,
        borderRadius: size * 0.32,
        boxShadow: "0 8px 20px rgba(168,85,247,0.25)",
      }}
    >
      <Icon name={icon} size={size * 0.48} color={Colors.white} />
    </span>
  );
}
