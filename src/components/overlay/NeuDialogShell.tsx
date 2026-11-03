import { NeuCard, NeuSurface } from "@/components/neu";
import { Icon, type IconName } from "@/components/icons/Icon";
import { NeuDepth, NeuTones, type NeuTone } from "@/lib/neu";
import { Colors } from "@/lib/colors";

/**
 * Vỏ dialog neu dùng chung (port NeuDialogShell): card nổi r28, ô icon neu
 * nhạt, tiêu đề Baloo 2 18, mô tả cuộn được, các nút hành động xếp dọc.
 * Dùng bên trong showDialog(...).
 */
export function NeuDialogShell({
  icon,
  title,
  message,
  actions,
  iconTone = NeuTones.primarySoft,
  iconColor = Colors.primary,
}: {
  icon: IconName;
  title: string;
  message?: string | null;
  actions: React.ReactNode;
  iconTone?: NeuTone;
  iconColor?: string;
}) {
  return (
    <NeuCard raised padding="26px 22px 14px" className="flex max-h-full flex-col">
      <div className="flex justify-center">
        <NeuSurface tone={iconTone} radius={18} depth={NeuDepth.m} width={56} height={56} className="flex items-center justify-center">
          <Icon name={icon} size={28} color={iconColor} />
        </NeuSurface>
      </div>
      <h2 className="mt-3.5 text-center font-baloo text-[18px] font-bold leading-[1.25] text-ink">{title}</h2>
      {message && (
        <div className="mt-2 min-h-0 overflow-y-auto">
          <p className="whitespace-pre-line text-center font-inter text-[14px] leading-[1.5] text-ink-2">{message}</p>
        </div>
      )}
      <div className="mt-5 flex flex-col">{actions}</div>
    </NeuCard>
  );
}

/** Nút chữ (TextButton của Material) dùng trong dialog/sheet. */
export function TextButton({
  children,
  onClick,
  color = Colors.primary,
  className,
  disabled,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  color?: string;
  className?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || !onClick}
      className={`min-h-11 rounded-full px-3 font-inter text-[14px] font-semibold transition-colors hover:bg-black/[0.04] disabled:opacity-40 ${className ?? ""}`}
      style={{ color, cursor: onClick && !disabled ? "pointer" : "default" }}
    >
      {children}
    </button>
  );
}
