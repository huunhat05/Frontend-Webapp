"use client";

// Khung màn có AppBar trắng (Scaffold + AppBar) của form hồ sơ / đổi mật khẩu:
// AppBar cố định, nội dung cuộn riêng. [children] nhận bề ngang vùng nội dung
// (như LayoutBuilder.maxWidth), 0 khi chưa đo.

import { ScreenAppBar } from "@/components/pro/ScreenAppBar";
import { Routes } from "@/lib/routes";
import { useElementWidth } from "@/components/pro/useElementWidth";
import { Colors } from "@/lib/colors";

export function PlainPage({
  title,
  showBack = true,
  children,
}: {
  title: string;
  showBack?: boolean;
  children: (width: number) => React.ReactNode;
}) {
  const [ref, width] = useElementWidth<HTMLDivElement>();
  return (
    <div ref={ref} className="flex h-dvh flex-col" style={{ background: Colors.white }}>
      <ScreenAppBar title={title} background={Colors.white} showBack={showBack} titleColor={Colors.inkSoft} backFallback={Routes.mainProfile} />
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
        {width > 0 && children(width)}
      </div>
    </div>
  );
}
