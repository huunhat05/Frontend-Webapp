// Style chữ dùng chung cho panel thương hiệu và minh hoạ của khung auth.
import { Colors } from "@/lib/colors";

export function label(size: number, weight = 500, color = Colors.ink2): React.CSSProperties {
  return { fontSize: size, fontWeight: weight, color };
}
