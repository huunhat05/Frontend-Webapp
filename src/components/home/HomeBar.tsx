"use client";

import { useEffect, useState } from "react";
import { Alpha } from "@/lib/colors";

/** Thanh tiến độ bo tròn, animation 500ms easeOutCubic khi giá trị đổi. */
export function Bar({ ratio, height = 6, gradient, color }: { ratio: number; height?: number; gradient?: string; color?: string }) {
  const target = Math.min(1, Math.max(0, Number.isFinite(ratio) ? ratio : 0));
  const [v, setV] = useState(0);
  useEffect(() => {
    const id = requestAnimationFrame(() => setV(target));
    return () => cancelAnimationFrame(id);
  }, [target]);
  return (
    <div
      role="presentation"
      className="relative w-full overflow-hidden"
      style={{ height, borderRadius: height, background: Alpha.violet122 }}
    >
      <div
        className="home-t"
        style={{
          height: "100%",
          width: `${v * 100}%`,
          borderRadius: height,
          background: gradient ?? color,
          transition: "width 500ms cubic-bezier(0.215, 0.61, 0.355, 1)",
          // home-t: tắt khi người dùng giảm chuyển động (xem HOME_CSS).
        }}
      />
    </div>
  );
}
