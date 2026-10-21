"use client";

// Đếm số bước điều hướng TRONG app để "quay lại" không thoát khỏi Snaf khi
// người dùng vào thẳng từ link ngoài / app ngân hàng (window.history.length
// đếm cả trang của site khác nên không dùng được).

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

const KEY = "snaf_nav_depth";

function read(): number {
  try {
    return Number(window.sessionStorage.getItem(KEY)) || 0;
  } catch {
    return 0;
  }
}

function write(n: number) {
  try {
    window.sessionStorage.setItem(KEY, String(Math.max(0, n)));
  } catch {}
}

let replacing = false;

/** Gọi ngay trước router.replace(): thay trang không thêm bước lịch sử. */
export function markReplace() {
  replacing = true;
}

/** Có trang trong app phía sau để router.back() quay về không. */
export function canGoBack(): boolean {
  return typeof window !== "undefined" && read() > 0;
}

/** Gắn một lần ở gốc app: +1 mỗi lần đổi trang, −1 khi lùi bằng nút back. */
export function useTrackNavigation() {
  const path = usePathname();
  const first = useRef(true);
  const popped = useRef(false);

  useEffect(() => {
    const onPop = () => {
      popped.current = true;
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      // Mở mới (gõ URL / link ngoài) → chưa có gì phía sau. Tải lại hoặc
      // back/forward vào app → giữ độ sâu đã lưu trong phiên của tab.
      const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
      if (!nav || nav.type === "navigate") write(0);
      return;
    }
    if (replacing) {
      replacing = false;
    } else if (popped.current) {
      popped.current = false;
      write(read() - 1);
    } else {
      write(read() + 1);
    }
  }, [path]);
}
