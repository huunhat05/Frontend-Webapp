"use client";

import { useSyncExternalStore } from "react";

// Breakpoint giống lib/utils/responsive.dart: mobile < 600 ≤ tablet < 1024 ≤ desktop.
export const BREAKPOINT_TABLET = 600;
export const BREAKPOINT_DESKTOP = 1024;

function subscribe(cb: () => void) {
  window.addEventListener("resize", cb);
  return () => window.removeEventListener("resize", cb);
}

/** Chiều rộng cửa sổ (0 khi render ở server/build tĩnh). */
export function useWindowWidth(): number {
  return useSyncExternalStore(subscribe, () => window.innerWidth, () => 0);
}

export function useBreakpoint() {
  const w = useWindowWidth();
  return {
    width: w,
    /** ≥ 600: sidebar thay bottom nav. */
    isWide: w >= BREAKPOINT_TABLET,
    isDesktop: w >= BREAKPOINT_DESKTOP,
    isMobile: w > 0 && w < BREAKPOINT_TABLET,
  };
}
