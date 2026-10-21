# Snaf Webapp — quy ước port từ Flutter

Bản web Next.js 16 + TypeScript + Tailwind v4 của app Snaf, **giao diện giống y hệt app Flutter**
(`../Frontend-App`). Chỉ là FRONTEND: gọi backend Spring Boot hiện có qua `src/lib/api`, không
thêm/sửa endpoint, không sửa gì trong `../Frontend-App` hay `../Backend-App`.

## Nguồn sự thật

- Mỗi màn web port 1-1 từ file Dart tương ứng trong `../Frontend-App/lib`. Đọc HẾT file Dart (kể cả
  widget con private `_Xxx`) trước khi viết. Giữ nguyên: chữ tiếng Việt, thứ tự khối, kích thước
  (px Flutter = px CSS), màu hex, bo góc, font, khoảng cách, trạng thái (loading/empty/error), luồng
  điều hướng, thông báo toast, xử lý lỗi theo `code` của backend.
- Không tự "cải tiến" bố cục hay đổi chữ. Chỉ khác khi web bắt buộc (vd camera dùng getUserMedia).
- Layout màn rộng (≥ 600px, `useBreakpoint().isWide`) cũng port theo nhánh `context.isWide` /
  `LayoutBuilder` trong Dart.

## Cấu trúc

- `src/app/**/page.tsx` — server component mỏng, chỉ render `<XxxScreen />` trong `<Suspense>`. Không sửa.
- `src/screens/XxxScreen.tsx` — `"use client"`, toàn bộ màn. Widget con riêng của màn đặt trong file
  màn hoặc `src/components/<khu-vuc>/`.
- `src/components/neu` — NeuSurface, NeuButton, NeuIconButton, NeuCard, NeuChip, NeuTextField,
  NeuInsetShell, NeuTapField, PasswordToggle, NeuSegmented, NeuFieldError, ErrorShake, Spinner.
- `src/components/icons/Icon.tsx` — `<Icon name="add_rounded" size={24} color=... />`, tên y như
  `Icons.xxx` của Flutter. Thiếu icon: thêm tên vào `scripts/icon-names.txt` rồi
  `node scripts/gen-icons.mjs` (KHÔNG sửa tay `paths.ts`).
- `src/components/overlay` — `showSheet((close) => ..., opts)`, `showDialog((close) => ..., opts)`
  trả Promise (thay showModalBottomSheet/showDialog), `SheetHandle`, `NeuDialogShell`, `TextButton`.
- `src/components/pro` — `ProBadge`, `ProIconTile`, `ProColors`, `proFeatureRows`, `PRO_HIGHLIGHTS`,
  `showPaywall(reason, router.push)`, `paywallReasonFromError(code)`.
- `src/components/nav` — `MainShell` (đã gắn cho các tab qua layout), `DesktopFrame` (bọc màn ngoài
  tab: camera, nutrition, pro, profile edit/change-password — truyền `navIndex` như `framedPage`),
  `PageHeader`, `BOTTOM_NAV_SPACE` (padding-bottom cho nội dung tab trên mobile).
- `src/components/brand/AppLogo.tsx` — `AppLogo`, `BrandWordmark`, `BrandColors`.
- `src/components/Toast.tsx` — `toast.success/error/info(msg)` (thay AppToast).
- `src/lib/api/endpoints.ts` — `authApi, profileApi, homeApi, nutritionApi, coachApi,
  subscriptionApi, appStatusApi`. `src/lib/api/models.ts` — kiểu + nhãn (MEAL_NAME, GOAL_LABEL...).
  Lỗi là `ApiError` (`.code`, `.friendlyMessage`); `errorMessage(e)` lấy chữ hiển thị.
- `src/lib/query.ts` — TanStack Query: `useProfile, useEntitlements, useHomeSummary,
  useNutritionDay(date), useNutritionMonth(month), useAppStatus`, `qk`, `queryClient`,
  `invalidateNutrition(date?)`, `markQuotaExhausted(feature)`.
- `src/stores/auth.ts` — `useAuth()` (status, email, onboarded, login, loginWithGoogle,
  changePassword, logout, completeOnboarding). Điều hướng theo đăng nhập do `AppGate` lo — màn không
  tự redirect khi đăng nhập/đăng xuất xong.
- `src/lib/neu.ts` — `NeuTones`, `NeuColors`, `NeuRadius`, `NeuDepth`, `withAlpha`, `lerpColor`...
- `src/lib/format.ts` — `formatApiDate, parseApiDate, sameDay, addDays, formatVnd, formatInt`.
- `src/lib/routes.ts` — `Routes.*` (y như AppRoutes). Điều hướng: `useRouter()` từ
  `next/navigation`; `context.push` → `router.push`, `context.go` → `router.replace` hoặc
  `router.push` tuỳ ngữ cảnh, `pop` → `router.back()`.
- `src/lib/useBreakpoint.ts` — `useBreakpoint()` → `{ isWide, isDesktop, isMobile, width }`.

## Ánh xạ Flutter → web

| Flutter | Web |
|---|---|
| `GoogleFonts.baloo2(...)` / `NeuText.heading*` | `className="font-baloo"` + size/weight |
| `GoogleFonts.inter` | `font-inter` (mặc định của body) |
| `GoogleFonts.balooBhai2` | `font-baloo-bhai` |
| `GoogleFonts.fredoka` | `font-fredoka` |
| `NeuButton(tone: NeuTones.x)` | `<NeuButton tone="x">` (tên tone dạng chuỗi) |
| `NeuSurface/NeuCard(tone: NeuTones.x)` | `tone={NeuTones.x}` (object) |
| `AppToast.error(context, m)` | `toast.error(m)` |
| `showPaywall(context, PaywallReason.x)` | `showPaywall("x", router.push)` |
| `ref.watch(profileNotifierProvider)` | `useProfile()` |
| `ref.invalidate(homeSummaryProvider)` | `queryClient.invalidateQueries({ queryKey: qk.home })` |
| `HapticFeedback.*` | `navigator.vibrate?.(10)` nếu cần, không bắt buộc |
| `CachedNetworkImage` | `<img loading="lazy" decoding="async">` với width/height cố định |
| `AnimatedXxx`, `TweenAnimationBuilder` | `motion/react` (`motion.div`, `AnimatePresence`) |
| `CustomPainter` | SVG inline hoặc CSS |

## Chất lượng (ui-ux-pro-max)

- Nút chỉ có icon phải có `aria-label`/`label`; vùng chạm ≥ 44×44.
- Không bỏ viền focus; `prefers-reduced-motion` đã được tôn trọng toàn cục (MotionConfig + CSS).
- Ảnh có kích thước cố định để không nhảy layout.
- Không dùng emoji làm icon (trừ khi bản Flutter dùng đúng emoji đó trong chữ).
- Không `any` trừ khi parse JSON; không thêm thư viện mới nếu không thật cần (hỏi trong báo cáo).
- Chạy `npx tsc --noEmit` và `npx eslint src` sạch trước khi báo xong.
