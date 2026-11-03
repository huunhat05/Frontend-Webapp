// Design token neumorphism/claymorphism — port từ lib/theme/neu_tokens.dart và
// lib/widgets/neu/clay_button_surface.dart. Bóng được tính bằng HSL giống hệt
// bản Flutter (sáng +9%, tối −13% lightness) rồi xuất ra CSS box-shadow.

import { Colors } from "@/lib/colors";

export interface NeuTone {
  base: string;
  onColor: string;
}

const tone = (base: string, onColor = Colors.ink): NeuTone => ({ base, onColor });

export const NeuTones = {
  mainWhite: tone(Colors.neuMain),
  authWhite: tone(Colors.neuAuth),
  authPurple: tone(Colors.violetSoft, Colors.violetInk),
  welcomeCta: tone(Colors.violetSoft, Colors.violetInk),
  onboardingCta: tone(Colors.violetSoft, Colors.violetInk),
  violetPink: tone(Colors.violetSoft, Colors.violetInk),
  secondaryButton: tone(Colors.secondaryButton),
  pastelPill: tone(Colors.neuMain),
  lavenderCard: tone(Colors.lavenderCard),
  dayChip: tone(Colors.neuMain),
  violet: tone(Colors.violetPastel, Colors.violetInk),
  mauve: tone("#EDE7F4", Colors.violetInk),
  primary: tone("#D0CDF4", Colors.primary),
  primarySoft: tone(Colors.primarySoft, Colors.primary),
  error: tone("#EDBBBB", Colors.danger),
  errorSoft: tone("#F8E4E4", Colors.danger),
  success: tone("#BFE3D2", Colors.successInk),
  warning: tone("#EEDDB2", Colors.warningInk),
  warningSoft: tone("#F7EFDD", Colors.warningInk),
  navFab: tone(Colors.neuMain),
  disabled: tone("#EDEAF2", Colors.disabledInk),
} as const satisfies Record<string, NeuTone>;

export type NeuToneName = keyof typeof NeuTones;

export const NeuColors = {
  hint: Colors.neuHint,
  errorRing: Colors.danger,
  focusAuth: Colors.violetInk,
  focusMain: Colors.violetMid,
  authSheetBg: Colors.neuAuth,
};

export const NeuRadius = { card: 28, listItem: 24, tag: 14, authSheet: 74 };
export const NeuDepth = { l: 6, m: 4, s: 3, pressed: 1 };

// ── Màu ─────────────────────────────────────────────────────────────────────

interface Hsl {
  h: number;
  s: number;
  l: number;
  a: number;
}

function hexToRgb(hex: string): [number, number, number, number] {
  let h = hex.replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  // #AARRGGBB (Flutter) hoặc #RRGGBB
  if (h.length === 8) {
    const a = parseInt(h.slice(0, 2), 16) / 255;
    return [parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), parseInt(h.slice(6, 8), 16), a];
  }
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), 1];
}

function toHsl(hex: string): Hsl {
  const [r8, g8, b8, a] = hexToRgb(hex);
  const r = r8 / 255,
    g = g8 / 255,
    b = b8 / 255;
  const max = Math.max(r, g, b),
    min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0,
    s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
    else if (max === g) h = ((b - r) / d + 2) * 60;
    else h = ((r - g) / d + 4) * 60;
  }
  return { h, s, l, a };
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function hslCss({ h, s, l, a }: Hsl): string {
  const H = Math.round(h * 10) / 10;
  const S = Math.round(s * 1000) / 10;
  const L = Math.round(l * 1000) / 10;
  return a < 1 ? `hsl(${H} ${S}% ${L}% / ${a})` : `hsl(${H} ${S}% ${L}%)`;
}

/** Đổi alpha cho màu hex → rgba(). */
export function withAlpha(hex: string, alpha: number): string {
  const [r, g, b, a] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${Math.round(clamp01(a * alpha) * 1000) / 1000})`;
}

/** Trộn tuyến tính 2 màu (như Color.lerp). */
export function lerpColor(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  const m = (x: number, y: number) => Math.round(x + (y - x) * t);
  return `rgb(${m(r1, r2)}, ${m(g1, g2)}, ${m(b1, b2)})`;
}

export function shadowPair(base: string) {
  const hsl = toHsl(base);
  return {
    light: hslCss({ ...hsl, l: clamp01(hsl.l + 0.09) }),
    dark: hslCss({ ...hsl, l: clamp01(hsl.l - 0.13) }),
  };
}

/** Flutter blurRadius → CSS blur (sigma = r·0.577+0.5, CSS blur ≈ 2·sigma). */
const cssBlur = (r: number) => Math.round((r * 0.57735 + 0.5) * 2 * 10) / 10;

export interface NeuShadowOptions {
  depth?: number;
  /** Ghi đè màu bóng tối (vd ô nhập lỗi ngả đỏ). */
  dark?: string;
  light?: string;
}

/** Khối nổi: bóng sáng trên-trái + tối dưới-phải nằm ngoài. */
export function raisedShadow(base: string, opts: NeuShadowOptions = {}): string {
  const d = opts.depth ?? NeuDepth.l;
  const p = shadowPair(base);
  const blur = cssBlur(d * 2.4);
  return `${-d}px ${-d}px ${blur}px ${opts.light ?? p.light}, ${d}px ${d}px ${blur}px ${opts.dark ?? p.dark}`;
}

/** Khối lõm: tối trên-trái, sáng dưới-phải nằm trong khối. */
export function insetShadow(base: string, opts: NeuShadowOptions = {}): string {
  const d = opts.depth ?? NeuDepth.l;
  const p = shadowPair(base);
  const blur = cssBlur(d * 2.4 * 0.7);
  return `inset ${d}px ${d}px ${blur}px ${opts.dark ?? p.dark}, inset ${-d}px ${-d}px ${blur}px ${opts.light ?? p.light}`;
}

/** Viền mảnh của khối phẳng (flat): base trộn 38% về phía bóng tối. */
export function flatBorder(base: string): string {
  const hsl = toHsl(base);
  const darkL = clamp01(hsl.l - 0.13);
  return hslCss({ ...hsl, l: hsl.l + (darkL - hsl.l) * 0.38 });
}

// ── Clay button palette ─────────────────────────────────────────────────────

export interface ClayPalette {
  top: string;
  bottom: string;
  ledge: string;
  foreground: string;
  border?: string;
  filled: boolean;
}

export const ClayPalettes = {
  violet: { top: Colors.clayTop, bottom: Colors.clayBottom, ledge: "#44198A", foreground: Colors.white, filled: true },
  danger: { top: "#EC5B5B", bottom: "#D32F2F", ledge: "#9E1C1C", foreground: Colors.white, filled: true },
  success: { top: "#1DB27E", bottom: Colors.successInk, ledge: "#056344", foreground: Colors.white, filled: true },
  disabled: {
    top: "#EFECF4",
    bottom: "#E6E2EE",
    ledge: "#D3CDDD",
    foreground: Colors.disabledInk,
    border: "#DCD6E6",
    filled: true,
  },
} as const satisfies Record<string, ClayPalette>;

/** Nút phụ: thân gần trắng, viền + gờ cùng sắc với tone. */
export function lightClayPalette(t: NeuTone): ClayPalette {
  const hsl = toHsl(t.base);
  return {
    top: Colors.white,
    bottom: hslCss({ ...hsl, l: clamp01(Math.min(hsl.l, 0.95) + 0.02) }),
    ledge: hslCss({ ...hsl, s: clamp01(hsl.s + 0.1), l: clamp01(hsl.l - 0.2) }),
    foreground: t.onColor,
    border: hslCss({ ...hsl, l: clamp01(hsl.l - 0.1) }),
    filled: false,
  };
}

const VIOLET_TONES: NeuToneName[] = ["authPurple", "welcomeCta", "onboardingCta", "violetPink", "violet", "primary"];

/** Ánh xạ tone neu sang nút clay giống ClayPalette.fromTone. */
export function clayPaletteFor(toneName: NeuToneName): ClayPalette {
  if (toneName === "disabled") return ClayPalettes.disabled;
  if (VIOLET_TONES.includes(toneName)) return ClayPalettes.violet;
  if (toneName === "error") return ClayPalettes.danger;
  if (toneName === "success") return ClayPalettes.success;
  return lightClayPalette(NeuTones[toneName]);
}

/** Độ dày gờ clay theo depth (l=6 → 4px, m=4 → 3px, s=3 → 2px). */
export const clayLedge = (depth: number) => Math.round(Math.min(5, Math.max(2, depth * 0.67)));
