"use client";

import { useRouter } from "next/navigation";
import { Icon } from "@/components/icons/Icon";
import { Routes } from "@/lib/routes";
import { canGoBack } from "@/lib/navHistory";
import { Colors } from "@/lib/colors";

type Router = ReturnType<typeof useRouter>;

/** Tương đương Navigator.maybePop: có lịch sử thì lùi, không thì về [fallback]. */
export function goBack(router: Router, fallback: string) {
  if (canGoBack()) router.back();
  else router.replace(fallback);
}

/**
 * AppBar Material (cao 56): nút quay lại 48×48 ở đầu, tiêu đề Baloo 2.
 * [titleSpacing]: 0 (Pro: tiêu đề sát nút), 16 (mặc định Material).
 */
export function ScreenAppBar({
  title,
  background,
  showBack = true,
  onBack,
  titleSpacing = 16,
  titleColor = Colors.ink,
  titleLineHeight,
  iconColor = "#1D1B20",
  backFallback = Routes.mainHome,
}: {
  title: string;
  background: string;
  showBack?: boolean;
  onBack?: () => void;
  titleSpacing?: number;
  titleColor?: string;
  titleLineHeight?: number;
  iconColor?: string;
  backFallback?: string;
}) {
  const router = useRouter();
  return (
    <header className="flex shrink-0 items-center" style={{ height: 56, background }}>
      {showBack && (
        <span className="flex shrink-0 items-center justify-center" style={{ width: 56 }}>
          <button
            type="button"
            aria-label="Quay lại"
            title="Quay lại"
            onClick={onBack ?? (() => goBack(router, backFallback))}
            className="flex h-12 w-12 items-center justify-center rounded-full transition-colors hover:bg-black/[0.06]"
            style={{ cursor: "pointer" }}
          >
            <Icon name="arrow_back_rounded" size={24} color={iconColor} />
          </button>
        </span>
      )}
      <h1
        className="min-w-0 flex-1 truncate font-baloo text-[18px] font-bold"
        style={{ color: titleColor, paddingLeft: titleSpacing, lineHeight: titleLineHeight }}
      >
        {title}
      </h1>
    </header>
  );
}
