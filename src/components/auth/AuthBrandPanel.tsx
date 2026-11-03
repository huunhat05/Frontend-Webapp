"use client";

// Panel thương hiệu bên trái của khung auth (desktop).

import { useLayoutEffect, useRef, useState } from "react";
import { Icon, type IconName } from "@/components/icons/Icon";
import { AppLogo, BrandColors, BrandWordmark } from "@/components/brand/AppLogo";
import { NeuSurface } from "@/components/neu";
import { NeuDepth, NeuTones } from "@/lib/neu";
import { ParallaxLayer } from "./parallax";
import { Colors } from "@/lib/colors";
import { label } from "./authBrandStyles";
import { PreviewCollage } from "./AuthPreviewCollage";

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

export function BrandPanel({ panelW, panelH }: { panelW: number; panelH: number }) {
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

const headline: React.CSSProperties = { fontSize: 40, fontWeight: 700, color: Colors.ink, lineHeight: 1.15 };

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
          background: `linear-gradient(to right, ${Colors.authViolet}, ${Colors.authBlue})`,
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
      <p className="font-inter" style={{ fontSize: 15.5, color: Colors.inkSubtle, lineHeight: 1.55 }}>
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
            <div style={label(15, 600, Colors.inkSoft)}>{title}</div>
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
      <Icon name={icon} size={16} color={Colors.success} />
      <span style={{ width: 6 }} />
      <span style={label(13, 500, Colors.inkSubtle)}>{text}</span>
    </div>
  );
}
