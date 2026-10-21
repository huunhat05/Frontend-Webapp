import localFont from "next/font/local";

// Font đóng gói sẵn (cùng file .ttf với app Flutter) — không tải từ Google lúc chạy.

export const inter = localFont({
  src: [
    { path: "../fonts/Inter-Regular.ttf", weight: "400" },
    { path: "../fonts/Inter-Medium.ttf", weight: "500" },
    { path: "../fonts/Inter-SemiBold.ttf", weight: "600" },
    { path: "../fonts/Inter-Bold.ttf", weight: "700" },
    { path: "../fonts/Inter-ExtraBold.ttf", weight: "800" },
  ],
  variable: "--nf-inter",
  display: "swap",
  // Đo trên bản Flutter: dòng Inter cao ≈1.35×cỡ chữ (metric file chỉ 1.21).
  // Nới ascent/descent đều 2 phía để line-height:normal khớp app.
  declarations: [
    { prop: "ascent-override", value: "103.9%" },
    { prop: "descent-override", value: "31.1%" },
    { prop: "line-gap-override", value: "0%" },
  ],
});

export const baloo2 = localFont({
  src: [
    { path: "../fonts/Baloo2-Medium.ttf", weight: "500" },
    { path: "../fonts/Baloo2-SemiBold.ttf", weight: "600" },
    { path: "../fonts/Baloo2-Bold.ttf", weight: "700" },
    { path: "../fonts/Baloo2-ExtraBold.ttf", weight: "800" },
  ],
  variable: "--nf-baloo2",
  display: "swap",
});

export const balooBhai2 = localFont({
  src: [
    { path: "../fonts/BalooBhai2-Regular.ttf", weight: "400" },
    { path: "../fonts/BalooBhai2-Medium.ttf", weight: "500" },
    { path: "../fonts/BalooBhai2-SemiBold.ttf", weight: "600" },
    { path: "../fonts/BalooBhai2-Bold.ttf", weight: "700" },
  ],
  variable: "--nf-baloo-bhai2",
  display: "swap",
});

export const fredoka = localFont({
  src: [{ path: "../fonts/Fredoka-Bold.ttf", weight: "700" }],
  variable: "--nf-fredoka",
  display: "swap",
});
