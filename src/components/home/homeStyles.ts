// Kiểu chữ (_HS) + vòng focus bàn phím dùng chung cho trang chủ.

import { Colors, Alpha } from "@/lib/colors";

/** Vòng focus bàn phím dùng chung cho mọi nút trên trang chủ. */
export const FOCUS = "outline-offset-2 focus-visible:outline-[2.5px] focus-visible:outline-violet-mid";

export const HS = {
  pill: { fontSize: 12, color: Alpha.black87, lineHeight: 1, fontWeight: 600 },
  greeting: { fontSize: 24, fontWeight: 700, color: Colors.inkSoft, lineHeight: 1.15 },
  greetingSub: { fontSize: 14, fontWeight: 500, color: Colors.ink2, lineHeight: 1.4 },
  greetingLarge: { fontSize: 30, fontWeight: 700, color: Colors.inkSoft, lineHeight: 1.15 },
  greetingSubLarge: { fontSize: 15, fontWeight: 500, color: Colors.ink2, lineHeight: 1.4 },
  cardTitle: { fontSize: 16, fontWeight: 700, color: Colors.inkSoft, lineHeight: 1.2 },
  label: { fontSize: 12, fontWeight: 600, color: Colors.ink2 },
  body: { fontSize: 13, fontWeight: 500, color: Colors.ink2, lineHeight: 1.4 },
  bigNumber: { fontSize: 26, fontWeight: 700, color: Colors.inkSoft, lineHeight: 1.05 },
  small: { fontSize: 11.5, fontWeight: 500, color: Colors.ink2 },
  link: { fontSize: 12.5, fontWeight: 700, color: Colors.secondary },
  onGradientTitle: { fontSize: 20, fontWeight: 700, color: Colors.white, lineHeight: 1.15 },
  onGradient: { fontSize: 13, fontWeight: 500, color: Colors.white, lineHeight: 1.4 },
  onGradientLabel: { fontSize: 11.5, fontWeight: 700, color: Colors.white, letterSpacing: 0.3 },
  actionOnWhite: { fontSize: 14, fontWeight: 700, color: Colors.secondary },
  missionTitle: { fontSize: 13.5, fontWeight: 600, color: Colors.inkSoft },
  badgeTitle: { fontSize: 11.5, fontWeight: 700, color: Colors.inkSoft, lineHeight: 1.2 },
} satisfies Record<string, React.CSSProperties>;
