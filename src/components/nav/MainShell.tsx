"use client";

// Khung các tab chính (home/stats/coach/profile) — port MainShell: mobile có
// CurvedNavBar dưới; màn rộng có SideNavBar trái + nội dung tối đa 1200px.
// DesktopFrame dùng cho trang con ngoài tab (camera, kết quả, Pro, sửa hồ sơ):
// mobile không có nav; màn rộng vẫn có sidebar.

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useBreakpoint } from "@/lib/useBreakpoint";
import { NAV_ROUTES, Routes } from "@/lib/routes";
import { prefetchTabData } from "@/lib/query";
import { useCoach } from "@/stores/coach";
import { CurvedNavBar } from "./CurvedNavBar";
import { SideNavBar } from "./SideNavBar";
import { Colors } from "@/lib/colors";

export const SHELL_CONTENT_MAX_WIDTH = 1200;

/** Khoảng chừa dưới cùng cho nội dung để không bị bottom nav che (mobile). */
export const BOTTOM_NAV_SPACE = "calc(110px + env(safe-area-inset-bottom))";

function navIndexOf(path: string) {
  const i = NAV_ROUTES.findIndex((r) => path.startsWith(r));
  return i;
}

export function MainShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const { isWide, isDesktop, width } = useBreakpoint();
  const routeIndex = navIndexOf(path);
  // Tab vừa chạm: nav bar đổi ngay, không chờ route mới tải xong. Hết hiệu
  // lực khi pathname đổi (route đã tới) — so theo path lúc chạm.
  const [pending, setPending] = useState<{ index: number; from: string } | null>(null);
  const current = pending && pending.from === path ? pending.index : routeIndex;

  // Tải sẵn payload route + dữ liệu các tab (kể cả lịch sử AI Coach) để
  // chuyển tab không phải chờ mạng.
  useEffect(() => {
    for (const r of NAV_ROUTES) if (r !== Routes.mainCamera) router.prefetch(r);
    prefetchTabData();
    useCoach.getState().preload();
  }, [router]);

  const onTap = (i: number) => {
    if (i === 2) {
      router.push(`${Routes.mainCamera}?from=${encodeURIComponent(path)}`);
      return;
    }
    if (i === current) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setPending({ index: i, from: path });
    router.push(NAV_ROUTES[i]);
  };

  if (width === 0) return <div className="min-h-dvh" />;

  if (isWide) {
    return (
      <div className="flex min-h-dvh" style={{ background: Colors.white }}>
        <SideNavBar currentIndex={current} extended={isDesktop} onTap={onTap} />
        <main className="min-w-0 flex-1">
          <div className="mx-auto w-full" style={{ maxWidth: SHELL_CONTENT_MAX_WIDTH }}>
            {children}
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-dvh">
      <main>{children}</main>
      <CurvedNavBar currentIndex={current} onTap={onTap} />
    </div>
  );
}

export function DesktopFrame({ navIndex = -1, children }: { navIndex?: number; children: React.ReactNode }) {
  const router = useRouter();
  const { isWide, isDesktop, width } = useBreakpoint();
  if (width === 0) return <div className="min-h-dvh" />;
  if (!isWide) return <>{children}</>;
  return (
    <div className="flex min-h-dvh" style={{ background: Colors.white }}>
      <SideNavBar
        currentIndex={navIndex}
        extended={isDesktop}
        onTap={(i) => {
          if (i === navIndex && i === 2) return;
          router.push(NAV_ROUTES[i]);
        }}
      />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

/** Tiêu đề trang cho bố cục PC (port PageHeader). */
export function PageHeader({
  title,
  subtitle,
  actions,
  className,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex items-center gap-2.5 ${className ?? ""}`}>
      <div className="min-w-0 flex-1">
        <h1 className="truncate font-baloo text-[28px] font-bold leading-[1.15] text-ink">{title}</h1>
        {subtitle && <p className="mt-0.5 font-inter text-[14px] font-medium leading-[1.4] text-ink-2">{subtitle}</p>}
      </div>
      {actions}
    </div>
  );
}
