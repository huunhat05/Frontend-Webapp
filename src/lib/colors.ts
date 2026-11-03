// Nguồn sự thật DUY NHẤT cho màu (phía TS).
//
// Phía CSS là khối `@theme` trong src/app/globals.css (cho class Tailwind như `text-ink`,
// `bg-neu-main`). Tên token TS ↔ biến CSS (camelCase ↔ kebab-case):
//   primary/primaryLight/primaryDark/secondary/success/successLight/error/errorLight/warning/
//   warningLight/hint/border/divider/surface/brandTop/brandBottom → --color-<kebab>
//   secondary → --color-secondary và --color-brand-deep (cùng giá trị)
//   ink → --color-ink, inkSoft → --color-ink-soft, ink2 → --color-ink-2
//   neuMain → --color-neu-main, neuAuth → --color-neu-auth, neuHint → --color-neu-hint
//   violetInk → --color-violet-ink, violetMid → --color-violet-mid
// Khi đổi một màu ở đây, đổi cùng giá trị ở @theme (và ngược lại).
//
// Quy tắc: đặt tên theo vai trò; hai vai trò khác giá trị (vd ink #111827 vs inkSoft #1F2937) là
// hai token riêng, không gộp. Màu trang trí chỉ dùng một lần (stop gradient minh hoạ...) để inline.

export const Colors = {
  // ── Cơ bản ────────────────────────────────────────────────────────────────
  white: "#FFFFFF",
  black: "#000000",

  // ── Chữ ───────────────────────────────────────────────────────────────────
  ink: "#111827", // chữ đậm nhất (@theme --color-ink, ô nhập, neu onColor)
  inkSoft: "#1F2937", // chữ chính trong các màn
  inkSubtle: "#4B5563", // chữ phụ đậm
  gray700: "#374151",
  ink2: "#6B7280", // chữ phụ / muted
  profileMuted: "#5B6472", // muted riêng của form hồ sơ
  hint: "#9CA3AF", // chữ mờ / icon mờ
  gray300: "#D1D5DB",
  placeholder: "#B8BEC8",
  lockedGray: "#C4C4CF",
  neuHint: "#7A7A7A", // placeholder ô neu

  // Chữ ngả tím
  plumInk: "#2B2440",
  plumDeep: "#3F3A52",
  plumText: "#4B4560",
  plumMuted: "#6B6480",
  plumFaint: "#9A93AB",
  lavenderMuted: "#8B7FA8",
  lavenderHint: "#A9A3B8",
  lavenderSubtle: "#8B83A0",
  lavenderIcon: "#B8B0C8",
  disabledInk: "#9C93AE",
  violetDeep: "#3B1A78",
  violetDeeper: "#3B1F73",

  // ── Đường kẻ / viền ───────────────────────────────────────────────────────
  border: "#E5E7EB",
  divider: "#F3F4F6",
  lavenderLine: "#E9E4F2",
  lavenderDivider: "#EDE8F4",
  lavenderBorder: "#E6E0F0",
  lavenderBorderAlt: "#E6E0EF",
  lavenderTrack: "#E2D9F0",
  lavenderRing: "#EEEAF5",
  lavenderMid: "#CFC7DD",
  starOff: "#D6D0E2",
  violetBorder: "#E4D6FA",

  // ── Bề mặt ────────────────────────────────────────────────────────────────
  surface: "#F9FAFB",
  neuMain: "#F4F2F8",
  neuAuth: "#EEE6F6",
  cardTint: "#FBFAFD",
  coachBg: "#F7F5FB",
  lavenderCard: "#F1ECF8",
  neutralBg: "#EEEEEE",
  violetTint: "#F0EAFB",
  violetTintLight: "#F3ECFF",
  violetMacroBg: "#F1EAFE",
  primarySoft: "#E7E5FA",
  secondaryButton: "#E3DDEE",
  violetSoft: "#D3C0EC",
  violetPastel: "#C9B3E6",
  errorTint: "#FDECEC",
  warmTint: "#FFF4E6",
  successTint: "#DCF0E7",

  // ── Thương hiệu / tím ─────────────────────────────────────────────────────
  brandTop: "#A957D7",
  brandBottom: "#ABC1FD",
  secondary: "#7C3AED", // tím chính (@theme: --color-secondary = --color-brand-deep)
  violetInk: "#5826A8", // tím đậm làm chữ / focus auth
  violetMid: "#7B5EA7", // viền focus
  clayTop: "#8257E0",
  clayBottom: "#6233C4",
  authViolet: "#9B4FD3",
  authPeriwinkle: "#8C8EF0",
  authBlue: "#6F86F2",
  primary: "#4F46E5",
  primaryLight: "#EEF2FF",
  primaryDark: "#3730A3",
  violet400: "#A78BFA",
  violet500: "#8B5CF6",
  violet700: "#6D28D9",
  indigo400: "#818CF8",
  fuchsia300: "#F0ABFC",

  // ── Trạng thái ────────────────────────────────────────────────────────────
  success: "#10B981",
  successLight: "#D1FAE5",
  successInk: "#0A8A60",
  successInkDeep: "#0A6B4B",
  error: "#EF4444",
  errorLight: "#FEE2E2",
  danger: "#B91C1C", // lỗi đậm (chữ/viền lỗi)
  warning: "#F59E0B",
  warningLight: "#FEF3C7",
  warningInk: "#92650A",

  // ── Macro / điểm / accent (thang Tailwind) ───────────────────────────────
  amber200: "#FDE68A",
  amber400: "#FBBF24",
  amber600: "#D97706",
  amber700: "#B45309",
  yellow600: "#CA8A04",
  yellow700: "#A16207",
  orange500: "#F97316",
  orange700: "#C2410C",
  deepOrange: "#FF5722",
  green500: "#22C55E",
  green600: "#16A34A",
  green700: "#15803D",
  emerald300: "#6EE7B7",
  emerald400: "#34D399",
  emerald600: "#059669",
  cyan300: "#67E8F9",
  sky400: "#38BDF8",
  red600: "#DC2626",
  rose400: "#FB7185",
  rose700: "#BE123C",
  pink500: "#EC4899",
  pink600: "#DB2777",
  pink700: "#BE185D",
};

/** Màu có alpha dùng lặp lại (rgba nguyên văn, để giữ đúng giá trị hiển thị). */
export const Alpha = {
  violet06: "rgba(124,58,237,0.06)",
  violet10: "rgba(124,58,237,0.1)",
  violet12: "rgba(124,58,237,0.12)",
  violet14: "rgba(124,58,237,0.14)",
  violet078: "rgba(124,58,237,0.078)",
  violet122: "rgba(124,58,237,0.122)",
  purple20: "rgba(168,85,247,0.2)",
  white0: "rgba(255,255,255,0)",
  white20: "rgba(255,255,255,0.2)",
  white80: "rgba(255,255,255,0.8)",
  white95: "rgba(255,255,255,0.95)",
  black12: "rgba(0,0,0,0.12)",
  black20: "rgba(0,0,0,0.2)",
  black26: "rgba(0,0,0,0.26)",
  black54: "rgba(0,0,0,0.54)",
  black87: "rgba(0,0,0,0.87)",
};
