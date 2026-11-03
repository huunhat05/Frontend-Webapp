"use client";

// Header mobile thu gọn theo cuộn của tab Hồ sơ.

import { useEffect, useRef } from "react";
import Link from "next/link";
import { Icon } from "@/components/icons/Icon";
import { ProBadge } from "@/components/pro/ProBadge";
import { Routes } from "@/lib/routes";
import { Colors, Alpha } from "@/lib/colors";
import { useIdentity } from "./ProfileIdentityCard";
import { T } from "./profileScreenTheme";

const HEADER_EXPANDED = 180;
const HEADER_COLLAPSED = 56;

/**
 * Header mobile thu gọn theo cuộn: cao 180 → 56. Phần đầy đủ (avatar lớn,
 * tên, email, mục tiêu) mờ dần + trôi lên; thanh gọn (avatar nhỏ + tên + nút
 * sửa) hiện dần ở nửa sau — không cắt xén nội dung khi khung co lại.
 */
export function CollapsingHeader({ width }: { width: number }) {
  const id = useIdentity();
  const barRef = useRef<HTMLDivElement>(null);
  const fullRef = useRef<HTMLDivElement>(null);
  const compactRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let raf = 0;
    const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
    const apply = () => {
      raf = 0;
      const range = HEADER_EXPANDED - HEADER_COLLAPSED;
      const t = clamp01(window.scrollY / range); // 0 = mở rộng, 1 = thu gọn
      const bar = barRef.current;
      if (bar) {
        bar.style.height = `${HEADER_EXPANDED - range * t}px`;
        bar.style.borderBottomLeftRadius = bar.style.borderBottomRightRadius = `${28 * (1 - t)}px`;
        bar.style.boxShadow = t >= 1 ? "0 6px 18px rgba(76,29,149,0.22)" : "none";
      }
      const full = fullRef.current;
      if (full) {
        full.style.opacity = String(clamp01(1 - t * 1.6));
        full.style.transform = `translateY(${-range * t * 0.35}px) scale(${1 - 0.06 * t})`;
        full.style.visibility = t > 0.65 ? "hidden" : "visible";
      }
      const compact = compactRef.current;
      if (compact) {
        const o = clamp01((t - 0.35) / 0.5);
        compact.style.opacity = String(o);
        compact.style.transform = `translateY(${(1 - o) * 8}px)`;
        compact.style.visibility = o > 0 ? "visible" : "hidden";
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(apply);
    };
    apply();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  // Gradient Flutter topLeft → bottomRight theo đúng đường chéo của hộp.
  const angle = 90 + (Math.atan(HEADER_EXPANDED / width) * 180) / Math.PI;
  const editButton = (size: number) => (
    <Link
      href={Routes.profileEdit}
      aria-label="Chỉnh sửa hồ sơ"
      title="Chỉnh sửa hồ sơ"
      className="flex shrink-0 items-center justify-center transition-colors hover:bg-white/30"
      style={{ width: size, height: size, background: Alpha.white20, borderRadius: size / 3.2 }}
    >
      <Icon name="edit_outlined" size={size >= 44 ? 20 : 18} color={Colors.white} />
    </Link>
  );

  return (
    <>
      <div className="sticky top-0 z-30" style={{ height: HEADER_COLLAPSED }}>
        <div
          ref={barRef}
          className="absolute inset-x-0 top-0 overflow-hidden"
          style={{
            height: HEADER_EXPANDED,
            background: `linear-gradient(${angle}deg, ${T.primary}, ${T.secondary})`,
            borderBottomLeftRadius: 28,
            borderBottomRightRadius: 28,
          }}
        >
          <span
            aria-hidden
            className="absolute rounded-full"
            style={{ top: -40, right: -30, width: 200, height: 200, border: "1.5px solid rgba(255,255,255,0.1)" }}
          />
          <span
            aria-hidden
            className="absolute rounded-full"
            style={{ bottom: -70, left: -40, width: 160, height: 160, background: "rgba(255,255,255,0.06)" }}
          />

          {/* Đầy đủ: căn giữa theo chiều dọc trong 180px */}
          <div
            ref={fullRef}
            className="absolute inset-x-0 top-0 flex items-center"
            style={{ height: HEADER_EXPANDED, padding: "0 20px", transformOrigin: "50% 0", willChange: "transform, opacity" }}
          >
            <div
              className="flex shrink-0 items-center justify-center rounded-full bg-white"
              style={{ width: 76, height: 76, boxShadow: "0 0 0 4px rgba(255,255,255,0.25), 0 8px 20px rgba(49,10,101,0.25)" }}
              aria-hidden
            >
              <span className="font-baloo text-[32px] font-bold" style={{ color: T.primary }}>
                {id.initial}
              </span>
            </div>
            <div className="ml-4 min-w-0 flex-1">
              <div className="flex items-center">
                <span className="min-w-0 truncate font-baloo text-[22px] font-bold leading-[1.2] text-white">{id.name}</span>
                {id.isPro && (
                  <span className="ml-2 shrink-0">
                    <ProBadge fontSize={10} />
                  </span>
                )}
              </div>
              <div className="mt-0.5 truncate font-inter text-[13px]" style={{ color: Alpha.white80 }}>
                {id.email}
              </div>
              {id.goalLabel && (
                <div
                  className="mt-2 inline-flex max-w-full items-center font-inter text-[11.5px] font-semibold text-white"
                  style={{ gap: 4, padding: "4px 10px", background: Alpha.white20, borderRadius: 999 }}
                >
                  <Icon name="track_changes_rounded" size={13} color={Colors.white} />
                  <span className="truncate">Mục tiêu: {id.goalLabel}</span>
                </div>
              )}
            </div>
            <div className="ml-3 self-start" style={{ marginTop: 38 }}>
              {editButton(44)}
            </div>
          </div>

          {/* Thu gọn: một hàng trong 56px */}
          <div
            ref={compactRef}
            className="absolute inset-x-0 top-0 flex items-center"
            style={{ height: HEADER_COLLAPSED, padding: "0 16px 0 20px", gap: 10, opacity: 0, visibility: "hidden" }}
          >
            <div className="flex shrink-0 items-center justify-center rounded-full bg-white" style={{ width: 34, height: 34 }} aria-hidden>
              <span className="font-baloo text-[16px] font-bold" style={{ color: T.primary }}>
                {id.initial}
              </span>
            </div>
            <span className="min-w-0 flex-1 truncate font-baloo text-[18px] font-bold text-white">{id.name}</span>
            {id.isPro && <ProBadge fontSize={9} />}
            {editButton(38)}
          </div>
        </div>
      </div>
      <div style={{ height: HEADER_EXPANDED - HEADER_COLLAPSED }} aria-hidden />
    </>
  );
}
