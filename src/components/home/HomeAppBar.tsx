"use client";

// App bar mobile của trang chủ: nổi lên khi cuộn ngược (floating + snap).

import { useEffect, useRef, useState } from "react";
import { AppLogo, BrandWordmark } from "@/components/brand/AppLogo";
import { PillsSkeleton } from "./HomeSkeleton";
import { PointsPill, StreakPill } from "./HomeParts";

export function HomeAppBar({ streak, points }: { streak?: number; points?: number }) {
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const last = useRef(0);

  useEffect(() => {
    last.current = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const dy = y - last.current;
      setScrolled(y > 0);
      if (y <= 64) setHidden(false);
      else if (dy > 6) setHidden(true);
      else if (dy < -6) setHidden(false);
      if (Math.abs(dy) > 6) last.current = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className="sticky top-0 z-30 bg-white"
      style={{
        paddingTop: "env(safe-area-inset-top)",
        boxShadow: scrolled ? "0 2px 4px rgba(0,0,0,0.08)" : "none",
        transform: hidden ? "translateY(-100%)" : "translateY(0)",
        transition: "transform 200ms ease, box-shadow 150ms ease",
      }}
    >
      <div className="flex items-center" style={{ height: 60, padding: "0 16px" }}>
        {/* Logo + chữ thương hiệu như sidebar PC; cả cụm là một ảnh có tên "Snaf" cho trình đọc màn hình. */}
        <div role="img" aria-label="Snaf" className="flex min-w-0 items-center" style={{ gap: 8 }}>
          <span aria-hidden className="flex">
            <AppLogo size={32} />
          </span>
          <span aria-hidden className="flex items-center">
            <BrandWordmark size={26} />
          </span>
        </div>
        <span className="flex-1" />
        {streak == null || points == null ? (
          <PillsSkeleton />
        ) : (
          <>
            <StreakPill current={streak} />
            <span style={{ width: 8 }} />
            <PointsPill total={points} />
          </>
        )}
      </div>
    </header>
  );
}
