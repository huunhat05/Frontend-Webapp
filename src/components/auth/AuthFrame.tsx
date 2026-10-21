"use client";

// Port của widgets/layout/auth_frame.dart: khung bao các màn auth/welcome/onboarding.
// - Mobile (< 600): trả về nội dung nguyên vẹn (cao đúng màn hình).
// - Tablet (600–1023): card bo góc căn giữa trên nền pastel.
// - Desktop (>= 1024): split layout — panel thương hiệu bên trái, card bên phải.
// Kích thước card được chia sẻ qua context để các màn tính `neuCompact`
// (MediaQuery.size.height < 700) theo card chứ không theo cả cửa sổ.

import { createContext, useContext, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { Icon, type IconName } from "@/components/icons/Icon";
import { AppLogo, BrandColors, BrandWordmark } from "@/components/brand/AppLogo";
import { BrandBackdrop } from "@/components/brand/BrandBackdrop";
import { NeuSurface } from "@/components/neu";
import { NeuDepth, NeuTones } from "@/lib/neu";
import { useBreakpoint } from "@/lib/useBreakpoint";
import { IdleFloat, MouseParallax, ParallaxLayer } from "./parallax";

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

// ── Panel thương hiệu (desktop) ─────────────────────────────────────────────

/** FittedBox(scaleDown) theo chiều rộng: thu nhỏ nội dung cho vừa khung. */
function FitWidth({ availW, children }: { availW: number; children: React.ReactNode }) {
  const innerRef = useRef<HTMLDivElement>(null);
  const [nat, setNat] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = innerRef.current;
    if (!el) return;
    const measure = () => setNat({ w: el.offsetWidth, h: el.offsetHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const scale = nat.w > 0 ? Math.min(1, availW / nat.w) : 1;
  return (
    <div style={{ width: nat.w * scale || undefined, height: nat.h * scale || undefined }}>
      <div ref={innerRef} style={{ width: "max-content", transform: `scale(${scale})`, transformOrigin: "top left" }}>
        {children}
      </div>
    </div>
  );
}

function BrandPanel({ panelW, panelH }: { panelW: number; panelH: number }) {
  // Màn ~1440–1600px (hoặc zoom trình duyệt) vẫn hiện minh hoạ, thu nhỏ vừa khung.
  const showPreview = panelW >= 820 && panelH >= 600;
  const content = (
    <div className="flex items-center">
      <div style={{ maxWidth: 440 }}>
        <ParallaxLayer depth={6}>
          <BrandIntro />
        </ParallaxLayer>
      </div>
      {showPreview && (
        <>
          <div style={{ width: 64 }} />
          <PreviewCollage />
        </>
      )}
    </div>
  );
  return (
    <div className="min-w-0 flex-1 overflow-y-auto">
      <div className="flex min-h-full items-center justify-center" style={{ padding: "32px 48px" }}>
        {showPreview ? <FitWidth availW={Math.max(0, panelW - 96)}>{content}</FitWidth> : content}
      </div>
    </div>
  );
}

const FEATURES: readonly (readonly [IconName, string, string])[] = [
  ["camera_alt_rounded", "Chụp món ăn", "AI nhận diện và phân tích dinh dưỡng ngay"],
  ["pie_chart_rounded", "Theo dõi mỗi ngày", "Calo, đạm, carb, béo trong một màn hình"],
  ["chat_bubble_rounded", "AI Coach", "Gợi ý bữa ăn hợp với mục tiêu của bạn"],
];

const headline: React.CSSProperties = { fontSize: 40, fontWeight: 700, color: "#111827", lineHeight: 1.15 };

function label(size: number, weight = 500, color = "#6B7280"): React.CSSProperties {
  return { fontSize: size, fontWeight: weight, color };
}

function BrandIntro() {
  return (
    <div className="flex flex-col items-start">
      <div className="flex items-center">
        <AppLogo size={60} />
        <div style={{ width: 16 }} />
        <BrandWordmark size={48} />
      </div>
      <div style={{ height: 28 }} />
      <div
        className="inline-flex items-center"
        style={{ padding: "6px 12px", borderRadius: 99, background: "rgba(255,255,255,0.75)", border: "1px solid rgba(124,58,237,0.2)" }}
      >
        <Icon name="auto_awesome_rounded" size={16} color={BrandColors.deep} />
        <span style={{ width: 6 }} />
        <span className="font-inter" style={{ fontSize: 13, fontWeight: 600, color: BrandColors.deep }}>
          Trợ lý dinh dưỡng AI
        </span>
      </div>
      <div style={{ height: 16 }} />
      <div className="font-baloo" style={headline}>
        Ăn uống
      </div>
      <div
        className="font-baloo"
        style={{
          ...headline,
          background: "linear-gradient(to right, #9B4FD3, #6F86F2)",
          WebkitBackgroundClip: "text",
          backgroundClip: "text",
          color: "transparent",
          display: "inline-block",
        }}
      >
        thông minh hơn
      </div>
      <div className="font-baloo" style={headline}>
        mỗi ngày
      </div>
      <div style={{ height: 14 }} />
      <p className="font-inter" style={{ fontSize: 15.5, color: "#4B5563", lineHeight: 1.55 }}>
        Chụp một tấm ảnh, Snaf lo phần còn lại: tính calo, cân macro và nhắc bạn đi đúng hướng.
      </p>
      <div style={{ height: 28 }} />
      {FEATURES.map(([icon, title, desc]) => (
        <div key={title} className="flex w-full items-center" style={{ marginBottom: 16 }}>
          <NeuSurface tone={NeuTones.mainWhite} radius={16} depth={NeuDepth.s} width={48} height={48} className="flex shrink-0 items-center justify-center">
            <Icon name={icon} size={24} color={NeuTones.violet.onColor} />
          </NeuSurface>
          <div style={{ width: 16 }} />
          <div className="min-w-0 flex-1 font-inter">
            <div style={label(15, 600, "#1F2937")}>{title}</div>
            <div style={{ ...label(13.5), marginTop: 2 }}>{desc}</div>
          </div>
        </div>
      ))}
      <div style={{ height: 8 }} />
      <div className="flex flex-wrap font-inter" style={{ columnGap: 18, rowGap: 8 }}>
        <TrustItem icon="check_circle_rounded" text="Miễn phí để bắt đầu" />
        <TrustItem icon="lock_rounded" text="Dữ liệu được bảo mật" />
      </div>
    </div>
  );
}

function TrustItem({ icon, text }: { icon: IconName; text: string }) {
  return (
    <div className="flex items-center">
      <Icon name={icon} size={16} color="#10B981" />
      <span style={{ width: 6 }} />
      <span style={label(13, 500, "#4B5563")}>{text}</span>
    </div>
  );
}

// ── Minh hoạ: các thẻ nổi mô phỏng màn trong app ────────────────────────────

function PreviewCollage() {
  return (
    <div aria-hidden className="relative shrink-0 font-inter" style={{ width: 370, height: 470 }}>
      {/* Mỗi thẻ một độ sâu: logo phía sau đi ngược chiều, thẻ phía trước đi nhiều hơn. */}
      <ParallaxLayer depth={-16} className="absolute" style={{ right: -6, top: 70 }}>
        <IdleFloat phase={0.5} amplitude={8} periodMs={5200}>
          <div style={{ transform: "rotate(0.12rad)" }}>
            <AppLogo size={150} />
          </div>
        </IdleFloat>
      </ParallaxLayer>
      <ParallaxLayer depth={20} className="absolute" style={{ left: 0, top: 0 }}>
        <IdleFloat>
          <div style={{ transform: "rotate(-0.04rad)" }}>
            <CalorieCard />
          </div>
        </IdleFloat>
      </ParallaxLayer>
      <ParallaxLayer depth={32} className="absolute" style={{ right: 0, top: 240 }}>
        <IdleFloat phase={0.33} periodMs={4800}>
          <div style={{ transform: "rotate(0.03rad)" }}>
            <MealCard />
          </div>
        </IdleFloat>
      </ParallaxLayer>
      <ParallaxLayer depth={26} className="absolute" style={{ left: 6, bottom: 0 }}>
        <IdleFloat phase={0.7} amplitude={5} periodMs={3800}>
          <CoachBubble />
        </IdleFloat>
      </ParallaxLayer>
    </div>
  );
}

function FloatCard({ width, children }: { width: number; children: React.ReactNode }) {
  return (
    <div
      style={{
        width,
        padding: 18,
        background: "rgba(255,255,255,0.95)",
        borderRadius: 24,
        border: "1px solid #fff",
        boxShadow: "0 18px 40px rgba(109,79,194,0.18)",
      }}
    >
      {children}
    </div>
  );
}

const MACROS: readonly (readonly [string, number, string])[] = [
  ["Đạm", 0.72, "#8B5CF6"],
  ["Carb", 0.58, "#60A5FA"],
  ["Béo", 0.41, "#F59E0B"],
];

function CalorieCard() {
  const dark = "#111827";
  const size = 96;
  const stroke = 10;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <FloatCard width={290}>
      <div className="flex items-center">
        <div className="relative shrink-0" style={{ width: size, height: size }}>
          <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="absolute inset-0">
            <defs>
              <linearGradient id="ring-grad" gradientUnits="userSpaceOnUse" x1="48" y1="0" x2="4" y2="72">
                <stop offset="0" stopColor={BrandColors.top} />
                <stop offset="1" stopColor="#7D93F5" />
              </linearGradient>
            </defs>
            <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#EDE7F8" strokeWidth={stroke} />
            <circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke="url(#ring-grad)"
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray={`${c * 0.72} ${c}`}
              transform={`rotate(-90 ${size / 2} ${size / 2})`}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span style={{ ...label(18, 700, dark), lineHeight: 1.2 }}>1.450</span>
            <span style={label(10)}>/ 2.000 kcal</span>
          </div>
        </div>
        <div style={{ width: 16 }} />
        <div className="min-w-0 flex-1">
          <div style={label(14, 700, dark)}>Hôm nay</div>
          <div style={{ height: 8 }} />
          {MACROS.map(([name, v, color]) => (
            <div key={name} className="flex items-center" style={{ marginBottom: 7 }}>
              <span style={{ width: 34, ...label(11) }}>{name}</span>
              <div className="flex-1 overflow-hidden" style={{ height: 6, borderRadius: 4, background: `${color}26` }}>
                <div style={{ width: `${v * 100}%`, height: "100%", background: color }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </FloatCard>
  );
}

function MealCard() {
  return (
    <FloatCard width={270}>
      <div className="flex items-center">
        <div
          className="flex shrink-0 items-center justify-center"
          style={{ width: 52, height: 52, borderRadius: 16, background: "linear-gradient(to right, #FFE4C7, #FFC9A8)" }}
        >
          <Icon name="ramen_dining_rounded" size={28} color="#D9733A" />
        </div>
        <div style={{ width: 14 }} />
        <div className="min-w-0 flex-1">
          <div style={label(15, 700, "#111827")}>Phở bò</div>
          <div style={{ ...label(12), marginTop: 2 }}>452 kcal · 28g đạm</div>
          <div className="flex items-center" style={{ marginTop: 6 }}>
            <Icon name="auto_awesome_rounded" size={13} color={BrandColors.deep} />
            <span style={{ width: 4 }} />
            <span className="truncate" style={label(11, 600, BrandColors.deep)}>
              AI nhận diện 98%
            </span>
          </div>
        </div>
      </div>
    </FloatCard>
  );
}

function CoachBubble() {
  return (
    <div className="flex items-end">
      <AppLogo size={40} shadow={false} />
      <div style={{ width: 10 }} />
      <div
        style={{
          width: 250,
          padding: "12px 16px",
          background: "linear-gradient(to bottom right, #A15CDA, #8C8EF0)",
          borderRadius: "20px 20px 20px 6px",
          boxShadow: "0 14px 30px rgba(109,79,194,0.25)",
        }}
      >
        <div style={label(11, 700, "rgba(255,255,255,0.85)")}>AI Coach</div>
        <div style={{ fontSize: 13.5, color: "#fff", lineHeight: 1.4, marginTop: 4 }}>Trưa nay đủ đạm rồi! Tối thêm một phần rau xanh là đẹp.</div>
      </div>
    </div>
  );
}
