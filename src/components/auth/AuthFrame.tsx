"use client";

// Port của widgets/layout/auth_frame.dart: khung bao các màn auth/welcome/onboarding.
// - Mobile (< 600): trả về nội dung nguyên vẹn (cao đúng màn hình).
// - Tablet (600–1023): card bo góc căn giữa trên nền pastel.
// - Desktop (>= 1024): split layout — panel thương hiệu bên trái, card bên phải.
// Kích thước card được chia sẻ qua context để các màn tính `neuCompact`
// (MediaQuery.size.height < 700) theo card chứ không theo cả cửa sổ.

import { createContext, useContext, useSyncExternalStore } from "react";
import { BrandBackdrop } from "@/components/brand/BrandBackdrop";
import { useBreakpoint } from "@/lib/useBreakpoint";
import { MouseParallax } from "./parallax";
import { BrandPanel } from "./AuthBrandPanel";

const CARD_WIDTH = 480;
const CARD_MAX_HEIGHT = 800;
const CARD_MIN_HEIGHT = 600;

interface FrameInfo {
  wide: boolean;
  /** Chiều cao khung chứa nội dung (card trên màn rộng, cửa sổ trên mobile). */
  height: number;
}

const FrameContext = createContext<FrameInfo>({ wide: false, height: 0 });

/** neuCompact: màn thấp (vd 360x640) → giảm kích thước. */
export function useAuthCompact(): boolean {
  const { height } = useContext(FrameContext);
  return height > 0 && height < 700;
}

function subscribeResize(cb: () => void) {
  window.addEventListener("resize", cb);
  return () => window.removeEventListener("resize", cb);
}

function useWindowHeight(): number {
  return useSyncExternalStore(subscribeResize, () => window.innerHeight, () => 0);
}

/** SafeArea: chỉ chừa tai thỏ/thanh điều hướng khi không nằm trong card. */
export function SafeArea({ children, className, style }: { children: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  const { wide } = useContext(FrameContext);
  return (
    <div
      className={className}
      style={{
        height: "100%",
        paddingTop: wide ? 0 : "env(safe-area-inset-top)",
        paddingBottom: wide ? 0 : "env(safe-area-inset-bottom)",
        paddingLeft: wide ? 0 : "env(safe-area-inset-left)",
        paddingRight: wide ? 0 : "env(safe-area-inset-right)",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export function AuthFrame({ children, cardColor = "#F9FFE3" }: { children: React.ReactNode; cardColor?: string }) {
  const { width, isWide, isDesktop } = useBreakpoint();
  const winH = useWindowHeight();

  if (!isWide) {
    return (
      <FrameContext.Provider value={{ wide: false, height: winH }}>
        <div className="relative h-dvh w-full overflow-hidden" style={{ background: cardColor }}>
          {children}
        </div>
      </FrameContext.Provider>
    );
  }

  const cardH = Math.min(winH, Math.min(CARD_MAX_HEIGHT, Math.max(CARD_MIN_HEIGHT, winH - 48)));
  const cardW = Math.min(CARD_WIDTH, width - 32);
  const gutter = width >= 1440 ? 96 : 48;

  const card = (
    <div
      style={{
        width: cardW,
        height: cardH,
        borderRadius: 36,
        boxShadow: "0 24px 60px rgba(139,111,208,0.22)",
        flexShrink: 0,
      }}
    >
      <div className="h-full w-full overflow-hidden" style={{ borderRadius: 36, background: cardColor, isolation: "isolate" }}>
        <FrameContext.Provider value={{ wide: true, height: cardH }}>{children}</FrameContext.Provider>
      </div>
    </div>
  );

  // Card form không gắn ParallaxLayer: đứng yên để gõ phím không bị rung.
  return (
    <MouseParallax className="relative h-dvh w-full overflow-hidden">
      <BrandBackdrop />
      {isDesktop ? (
        <div className="absolute inset-0 flex">
          <BrandPanel panelW={width - cardW - 16 - gutter} panelH={winH} />
          <div className="flex shrink-0 items-center justify-center" style={{ paddingRight: gutter, paddingLeft: 16 }}>
            {card}
          </div>
        </div>
      ) : (
        <div className="absolute inset-0 flex items-center justify-center">{card}</div>
      )}
    </MouseParallax>
  );
}
