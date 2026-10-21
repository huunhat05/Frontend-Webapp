// Sinh src/components/icons/paths.ts từ @material-design-icons/svg — chỉ các
// icon app Flutter dùng. Tên giữ như Flutter: x_rounded → bộ "round",
// x_outlined → "outlined", còn lại → "filled".
// Chạy: node scripts/gen-icons.mjs <tên icon...>   (không tham số = danh sách mặc định)
import fs from "node:fs";
import path from "node:path";

const root = path.resolve("node_modules/@material-design-icons/svg");
const names = process.argv.slice(2).length
  ? process.argv.slice(2)
  : fs.readFileSync("scripts/icon-names.txt", "utf8").split(/\s+/).filter(Boolean);

// Tên Flutter không có trong gói → đổi sang tên/bộ tương ứng.
const ALIASES = {
  info_outline_rounded: ["outlined", "info"],
  lock_outline_rounded: ["outlined", "lock"],
  radio_button_off_rounded: ["round", "radio_button_unchecked"],
  copy_rounded: ["round", "content_copy"],
};
// Icon chỉ có trong Material Symbols (viewBox 0 -960 960 960 → thu về 24).
const sym = (d) => `<path transform="translate(0 24) scale(0.025)" d="${d}"/>`;
const EXTRA = {
  eco_rounded: sym("M444-80q-42 0-78.5-8T298-112q32-119 87.5-230.5T535-529q-112 54-194.5 150T228-161q-4-4-7.5-7t-7.5-7q-45-45-69-103t-24-122q0-69 26-133t75-113q70-72 175-97t303-17q20 1 36.5 8.5T765-731q13 13 21 29.5t9 36.5q10 194-17 302t-99 180q-48 50-109 76.5T444-80Z"),
  apple_rounded: sym("M281.5-201.5Q200-283 200-400q0-100 61.5-176.5T420-674q-34-6-60-25.5T316-747q-18-28-27-62.5t-9-70.5q43-2 81 13.5t67 42.5q29 27 45.5 64t15.5 80q14-43 39.5-80t57.5-69q9-9 21-9t21 9q9 9 9 21t-9 21q-25 25-45 54t-34 61q94 24 152.5 99.5T760-400q0 117-81.5 198.5T480-120q-117 0-198.5-81.5Z"),
};
const out = {};
const missing = [];
for (const name of names) {
  if (EXTRA[name]) { out[name] = EXTRA[name]; continue; }
  let style = "filled";
  let base = name;
  if (name.endsWith("_rounded")) { style = "round"; base = name.slice(0, -8); }
  else if (name.endsWith("_outlined")) { style = "outlined"; base = name.slice(0, -9); }
  if (ALIASES[name]) [style, base] = ALIASES[name];
  const file = path.join(root, style, `${base}.svg`);
  if (!fs.existsSync(file)) { missing.push(name); continue; }
  const svg = fs.readFileSync(file, "utf8");
  const inner = svg.replace(/^<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
  out[name] = inner;
}
const body = Object.entries(out)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([k, v]) => `  ${k}: ${JSON.stringify(v)},`)
  .join("\n");
fs.writeFileSync(
  "src/components/icons/paths.ts",
  `// SINH TỰ ĐỘNG bởi scripts/gen-icons.mjs — không sửa tay.\n// Nội dung SVG (viewBox 0 0 24 24) của Material Icons giống bộ Icons của Flutter.\n\nexport const ICON_PATHS = {\n${body}\n} as const;\n\nexport type IconName = keyof typeof ICON_PATHS;\n`,
);
console.log(`ok ${Object.keys(out).length} icons`, missing.length ? `missing: ${missing.join(" ")}` : "");
