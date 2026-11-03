"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { AuthFrame, SafeArea } from "@/components/auth/AuthFrame";
import { bhai } from "@/components/auth/AuthShared";
import { AppLogo } from "@/components/brand/AppLogo";
import { Icon } from "@/components/icons/Icon";
import { NeuButton } from "@/components/neu";
import { NeuDepth, type NeuToneName } from "@/lib/neu";
import { useAuth } from "@/stores/auth";
import { Colors, Alpha } from "@/lib/colors";

// Ảnh món ăn trong bản Flutter là URL Figma đã hết hạn nên luôn rơi về nền màu
// (errorWidget) — bản web vẽ thẳng nền màu đó.

interface Slide {
  title: string;
  description: string;
  accentColor: string;
}

const SLIDES: readonly Slide[] = [
  {
    title: "Xây dựng thói quen ăn uống\nlành mạnh hơn",
    description:
      "Chụp ảnh khẩu phần ăn để AI nhận diện thức ăn, tính toán calories, protein, carbs, fat tự động. Không cần nhập thủ công.",
    accentColor: "#E6D3F4",
  },
  {
    title: "Trợ lý sức khỏe AI",
    description: "Phân tích thói quen ăn uống. Đưa lời khuyên cá nhân hóa. Cảnh báo khi dinh dưỡng không cân bằng.",
    accentColor: "#CEE5FA",
  },
  {
    title: '"Hôm nay ăn gì?"',
    description: "AI gợi ý thực đơn phù hợp dựa trên mục tiêu dinh dưỡng, sở thích, và xu hướng ăn của bạn.",
    accentColor: "#D4F4E6",
  },
];

export function OnboardingScreen() {
  const [splashDone, setSplashDone] = useState(false);

  useEffect(() => {
    // Tự đóng màn chờ sau 2.2s
    const id = setTimeout(() => setSplashDone(true), 2200);
    return () => clearTimeout(id);
  }, []);

  return (
    <AuthFrame cardColor={Colors.white}>
      <div className="relative h-full overflow-hidden bg-white">
        <AnimatePresence initial={false}>
          {splashDone ? (
            <motion.div
              key="slides"
              className="absolute inset-0"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5, ease: "easeOut" }}
            >
              <SlidesView />
            </motion.div>
          ) : (
            <motion.div
              key="splash"
              className="absolute inset-0"
              initial={{ opacity: 1 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5, ease: "easeOut" }}
            >
              <SplashView />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </AuthFrame>
  );
}

// ── Splash ("màn hình chờ") ─────────────────────────────────────────────────

function FoodCircle({ diameter, rotate = 0, style }: { diameter: number; rotate?: number; style: React.CSSProperties }) {
  return (
    <div
      aria-hidden
      className="absolute rounded-full"
      style={{ width: diameter, height: diameter, background: Colors.neutralBg, transform: `rotate(${rotate}rad)`, ...style }}
    />
  );
}

function SplashView() {
  return (
    <SafeArea>
      <div className="relative h-full">
        <FoodCircle diameter={200} style={{ top: "16%", right: "-12%" }} />
        <FoodCircle diameter={230} rotate={-1.3} style={{ bottom: "8%", left: "-15%" }} />
        <FoodCircle diameter={180} rotate={0.5} style={{ top: "40%", left: "-5%" }} />
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="flex items-center justify-center rounded-full" style={{ width: 180, height: 180, background: Colors.neutralBg }}>
            <span style={bhai(32, 700, Colors.black, -0.32)}>Snaf</span>
          </div>
        </div>
      </div>
    </SafeArea>
  );
}

// ── Slides ──────────────────────────────────────────────────────────────────

function SlidesView() {
  const completeOnboarding = useAuth((s) => s.completeOnboarding);
  const reduce = useReducedMotion();
  const pagerRef = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);
  const isFirst = current === 0;
  const isLast = current === SLIDES.length - 1;

  const goTo = (i: number) => {
    const el = pagerRef.current;
    if (!el) return;
    el.scrollTo({ left: i * el.clientWidth, behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <SafeArea>
      <div className="flex h-full flex-col">
        {/* Logo */}
        <div style={{ paddingLeft: 26, paddingTop: 14 }}>
          <AppLogo size={46} />
        </div>

        {/* Slides */}
        <div
          ref={pagerRef}
          role="group"
          aria-roledescription="carousel"
          aria-label="Giới thiệu Snaf"
          className="no-scrollbar flex min-h-0 flex-1 overflow-x-auto overflow-y-hidden"
          style={{ scrollSnapType: "x mandatory", overscrollBehaviorX: "contain" }}
          onScroll={(e) => {
            const el = e.currentTarget;
            const i = Math.round(el.scrollLeft / Math.max(1, el.clientWidth));
            setCurrent((c) => (c === i ? c : Math.min(SLIDES.length - 1, Math.max(0, i))));
          }}
        >
          {SLIDES.map((s, i) => (
            <SlidePage key={i} slide={s} index={i} total={SLIDES.length} />
          ))}
        </div>

        {/* Bottom nav: lề ngang 28, bottom 32 */}
        <div style={{ padding: "0 28px 32px" }}>
          <div className="flex justify-center" aria-hidden>
            {SLIDES.map((_, i) => {
              const active = i === current;
              return (
                <span
                  key={i}
                  style={{
                    margin: "0 3px",
                    width: active ? 20 : 7,
                    height: 6,
                    borderRadius: 3,
                    background: active ? "rgba(0,0,0,0.75)" : "rgba(0,0,0,0.18)",
                    transition: "width 250ms ease-in-out, background-color 250ms ease-in-out",
                  }}
                />
              );
            })}
          </div>
          <div style={{ height: 14 }} />
          <div className="flex justify-between">
            <NavPill
              label={isFirst ? "Bỏ qua" : "Quay lại"}
              onClick={isFirst ? completeOnboarding : () => goTo(current - 1)}
              gradient={false}
              showBackArrow={!isFirst}
            />
            <NavPill label={isLast ? "Hoàn thành" : "Tiếp tục"} onClick={isLast ? completeOnboarding : () => goTo(current + 1)} gradient showNextArrow />
          </div>
        </div>
      </div>
    </SafeArea>
  );
}

function SlidePage({ slide, index, total }: { slide: Slide; index: number; total: number }) {
  return (
    <div
      role="group"
      aria-roledescription="slide"
      aria-label={`${index + 1} / ${total}`}
      className="relative h-full w-full shrink-0 overflow-hidden"
      style={{ scrollSnapAlign: "start", scrollSnapStop: "always" }}
    >
      {/* Vòng tròn trang trí (nửa dưới) */}
      <div aria-hidden className="absolute rounded-full" style={{ right: -30, bottom: 30, width: 260, height: 260, background: slide.accentColor }} />
      <div
        aria-hidden
        className="absolute rounded-full"
        style={{ left: -40, bottom: 80, width: 170, height: 170, background: slide.accentColor, opacity: 0.6 }}
      />

      {/* Nội dung chữ (phía trên) */}
      <div className="relative flex flex-col items-center text-center" style={{ padding: "20px 26px 0" }}>
        <div style={bhai(40, 700, Colors.black, -0.4, { lineHeight: 1.1 })}>Snaf</div>
        <div style={{ height: 20 }} />
        <h2 className="whitespace-pre-line" style={bhai(24, 600, Colors.black, -0.24, { lineHeight: 1.25 })}>
          {slide.title}
        </h2>
        <div style={{ height: 12 }} />
        <p style={bhai(13.5, 400, Alpha.black87, -0.14, { lineHeight: 1.5 })}>{slide.description}</p>
      </div>
    </div>
  );
}

function NavPill({
  label,
  onClick,
  gradient,
  showBackArrow = false,
  showNextArrow = false,
}: {
  label: string;
  onClick: () => void;
  gradient: boolean;
  showBackArrow?: boolean;
  showNextArrow?: boolean;
}) {
  // Nút chính: tone onboardingCta (nút đặc chữ trắng); nút phụ: authWhite chữ xám.
  const tone: NeuToneName = gradient ? "onboardingCta" : "authWhite";
  const fg = gradient ? "currentColor" : "#5A5A5A";
  return (
    <NeuButton onClick={onClick} width={122} height={42} depth={NeuDepth.m} paddingX={10} tone={tone}>
      <span className="flex min-w-0 items-center">
        {showBackArrow && (
          <>
            <Icon name="arrow_back_ios_new_rounded" size={13} color={fg} />
            <span style={{ width: 4 }} />
          </>
        )}
        <span className="truncate" style={bhai(15, gradient ? 700 : 600, fg, -0.15)}>
          {label}
        </span>
        {showNextArrow && (
          <>
            <span style={{ width: 4 }} />
            <Icon name="arrow_forward_ios_rounded" size={13} color={fg} />
          </>
        )}
      </span>
    </NeuButton>
  );
}
