"use client";

// Visual viewport (bàn phím ảo) cho màn AI Coach.

import { useSyncExternalStore } from "react";

function subscribeVv(cb: () => void) {
  const vv = window.visualViewport;
  vv?.addEventListener("resize", cb);
  vv?.addEventListener("scroll", cb);
  window.addEventListener("resize", cb);
  return () => {
    vv?.removeEventListener("resize", cb);
    vv?.removeEventListener("scroll", cb);
    window.removeEventListener("resize", cb);
  };
}
export const useVvHeight = () => useSyncExternalStore(subscribeVv, () => Math.round(window.visualViewport?.height ?? window.innerHeight), () => 0);
export const useVvTop = () => useSyncExternalStore(subscribeVv, () => Math.round(window.visualViewport?.offsetTop ?? 0), () => 0);
export const useInnerHeight = () => useSyncExternalStore(subscribeVv, () => window.innerHeight, () => 0);
