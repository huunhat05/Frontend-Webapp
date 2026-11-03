"use client";

// Minh hoạ: các thẻ nổi mô phỏng màn trong app (panel thương hiệu desktop).

import { Icon } from "@/components/icons/Icon";
import { AppLogo, BrandColors } from "@/components/brand/AppLogo";
import { IdleFloat, ParallaxLayer } from "./parallax";
import { Colors, Alpha } from "@/lib/colors";
import { label } from "./authBrandStyles";

export function PreviewCollage() {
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
        background: Alpha.white95,
        borderRadius: 24,
        border: `1px solid ${Colors.white}`,
        boxShadow: "0 18px 40px rgba(109,79,194,0.18)",
      }}
    >
      {children}
    </div>
  );
}

const MACROS: readonly (readonly [string, number, string])[] = [
  ["Đạm", 0.72, Colors.violet500],
  ["Carb", 0.58, "#60A5FA"],
  ["Béo", 0.41, Colors.warning],
];

function CalorieCard() {
  const dark = Colors.ink;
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
          <div style={label(15, 700, Colors.ink)}>Phở bò</div>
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
          background: `linear-gradient(to bottom right, #A15CDA, ${Colors.authPeriwinkle})`,
          borderRadius: "20px 20px 20px 6px",
          boxShadow: "0 14px 30px rgba(109,79,194,0.25)",
        }}
      >
        <div style={label(11, 700, "rgba(255,255,255,0.85)")}>AI Coach</div>
        <div style={{ fontSize: 13.5, color: Colors.white, lineHeight: 1.4, marginTop: 4 }}>Trưa nay đủ đạm rồi! Tối thêm một phần rau xanh là đẹp.</div>
      </div>
    </div>
  );
}
