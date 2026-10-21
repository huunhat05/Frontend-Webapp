import { ICON_PATHS, type IconName } from "./paths";

export type { IconName };

interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
  className?: string;
  /** Có nhãn → đọc được bằng trình đọc màn hình; không → ẩn (trang trí). */
  label?: string;
  style?: React.CSSProperties;
}

/** Material Icon (cùng bộ với Icons của Flutter), mặc định màu chữ hiện tại. */
export function Icon({ name, size = 24, color = "currentColor", className, label, style }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill={color}
      className={className}
      style={{ flexShrink: 0, ...style }}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      dangerouslySetInnerHTML={{ __html: ICON_PATHS[name] }}
    />
  );
}
