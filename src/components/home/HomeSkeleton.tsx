"use client";

// Skeleton của trang chủ — cùng khung với layout thật để dữ liệu về không làm nhảy bố cục.

import { BADGE_H, BADGE_W } from "@/components/home/HomeParts";
import { Colors } from "@/lib/colors";

export function Skel({ w = "100%", h, r = 12, className }: { w?: number | string; h: number; r?: number; className?: string }) {
  return <div aria-hidden className={`home-skel ${className ?? ""}`} style={{ width: w, height: h, borderRadius: r, flexShrink: 0 }} />;
}

function SkelCard({ children, pad = "20px" }: { children: React.ReactNode; pad?: string }) {
  return (
    <div style={{ borderRadius: 28, background: Colors.neuMain, padding: pad }}>
      {children}
    </div>
  );
}

export function GreetingSkeleton({ large = false }: { large?: boolean }) {
  return (
    <div>
      <Skel w="62%" h={large ? 32 : 25} r={10} />
      <div style={{ height: 6 }} />
      <Skel w="82%" h={large ? 16 : 15} r={8} />
    </div>
  );
}

export function HeroSkeleton({ ringSize = 164 }: { ringSize?: number }) {
  return (
    <SkelCard pad="20px">
      <Skel w={80} h={20} r={8} />
      <div style={{ height: 16 }} />
      <div className="flex flex-wrap items-center" style={{ columnGap: 24, rowGap: 20 }}>
        <div className="mx-auto flex flex-col items-center">
          <Skel w={ringSize} h={ringSize} r={999} />
          <div style={{ height: 10 }} />
          <Skel w={190} h={14} r={7} />
          <div style={{ height: 15 }} />
          <Skel w={204} h={32} r={16} />
          <div style={{ height: 6 }} />
        </div>
        <div className="flex min-w-[200px] flex-1 flex-col" style={{ gap: 14 }}>
          {[0, 1, 2].map((i) => (
            <div key={i}>
              <Skel w="55%" h={14} r={7} />
              <div style={{ height: 6 }} />
              <Skel h={8} r={8} />
            </div>
          ))}
        </div>
      </div>
    </SkelCard>
  );
}

export function ActionsSkeleton() {
  return (
    <SkelCard>
      <div className="flex items-start" style={{ gap: 12 }}>
        <Skel w={48} h={48} r={999} />
        <div className="flex-1">
          <Skel w={100} h={13} r={6} />
          <div style={{ height: 6 }} />
          <Skel w={140} h={20} r={8} />
          <div style={{ height: 8 }} />
          <Skel w="80%" h={18} r={8} />
        </div>
      </div>
      <div className="grid" style={{ gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 8, marginTop: 16 }}>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex flex-col items-center" style={{ gap: 4 }}>
            <Skel w={28} h={14} r={6} />
            <Skel h={56} r={16} />
            <Skel w={40} h={14} r={6} />
          </div>
        ))}
      </div>
      <div className="flex" style={{ marginTop: 16, gap: 12 }}>
        <div style={{ flex: 2 }}>
          <Skel h={56} r={20} />
        </div>
        <div style={{ flex: 1 }}>
          <Skel h={56} r={20} />
        </div>
      </div>
    </SkelCard>
  );
}

export function QuickAddSkeleton() {
  return (
    <SkelCard>
      <Skel w="55%" h={20} r={8} />
      <div style={{ height: 14 }} />
      <Skel h={44} r={14} />
      <div className="grid" style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8, marginTop: 12 }}>
        {[0, 1, 2, 3].map((i) => (
          <Skel key={i} h={60} r={18} />
        ))}
      </div>
    </SkelCard>
  );
}

export function MissionsSkeleton() {
  return (
    <SkelCard pad="20px 20px 12px">
      <Skel w="45%" h={20} r={8} />
      <div style={{ height: 14 }} />
      <Skel h={8} r={8} />
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex items-center" style={{ padding: "11px 0", gap: 12 }}>
          <Skel w={26} h={26} r={999} />
          <div className="flex-1">
            <Skel w="60%" h={15} r={7} />
            <div style={{ height: 6 }} />
            <Skel w="35%" h={12} r={6} />
          </div>
          <Skel w={38} h={24} r={12} />
        </div>
      ))}
    </SkelCard>
  );
}

export function StreakWeekSkeleton() {
  return <Skel h={134} r={24} />;
}

export function WeightSkeleton() {
  return <Skel h={190} r={24} />;
}

export function AchievementsSkeleton({ wrap = false, bleed = 18 }: { wrap?: boolean; bleed?: number }) {
  return (
    <div>
      <div className="flex items-center">
        <Skel w={90} h={20} r={8} />
      </div>
      <div style={{ height: 12 }} />
      <div
        className={wrap ? "flex flex-wrap" : "no-scrollbar flex overflow-hidden"}
        style={wrap ? { gap: 12 } : { height: BADGE_H + 12, margin: `0 -${bleed}px`, padding: `6px ${bleed}px`, gap: 12 }}
      >
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <Skel key={i} w={BADGE_W} h={BADGE_H} r={24} />
        ))}
      </div>
    </div>
  );
}

export function PillsSkeleton() {
  return (
    <div className="flex" style={{ gap: 6 }}>
      <Skel w={44} h={34} r={17} />
      <Skel w={84} h={34} r={17} />
    </div>
  );
}
