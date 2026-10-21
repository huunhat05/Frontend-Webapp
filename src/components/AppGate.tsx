"use client";

// Điều hướng theo trạng thái — port _RouterNotifier.redirect của bản Flutter:
// bảo trì > chưa đăng nhập > chưa onboarding > hồ sơ chưa hoàn thiện > vào app.
// Trong lúc chưa quyết định được (đang đọc token / tải profile) hiển thị nền
// trống cùng màu để không nháy trang sai.

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/stores/auth";
import { useAppStatus, useProfile } from "@/lib/query";
import { Routes } from "@/lib/routes";
import { markReplace, useTrackNavigation } from "@/lib/navHistory";

function resolveRedirect(
  path: string,
  s: {
    status: "loading" | "authed" | "guest";
    onboarded: boolean;
    maintenance: { active: boolean; allowLogin: boolean } | null;
    profileLoading: boolean;
    profileCompleted: boolean | null;
  },
): string | null | "wait" {
  if (s.status === "loading") return "wait";

  const m = s.maintenance;
  if (m?.active) {
    if (!m.allowLogin) return path === Routes.maintenance ? null : Routes.maintenance;
    if (path.startsWith("/auth") || path === Routes.maintenance) return null;
    return Routes.maintenance;
  }
  if (path === Routes.maintenance) {
    if (!m) return null; // status chưa tải xong → đứng chờ
    if (s.status !== "authed") return Routes.authWelcome;
    if (!s.onboarded) return Routes.onboarding;
    return Routes.mainHome;
  }

  if (s.status !== "authed") return path.startsWith("/auth") ? null : Routes.authWelcome;
  if (!s.onboarded) return path.startsWith("/onboarding") ? null : Routes.onboarding;

  // Cổng hoàn thiện hồ sơ: đang tải → đứng yên; lỗi mạng → cho vào app.
  if (s.profileLoading) return path.startsWith("/auth") || path === "/" ? "wait" : null;
  if (s.profileCompleted === false) return path === Routes.profileSetup ? null : Routes.profileSetup;
  if (path === Routes.profileSetup) return null;

  if (path.startsWith("/auth") || path.startsWith("/onboarding")) return Routes.mainHome;
  if (path === "/" || path === "/main") return Routes.mainHome;
  return null;
}

export function AppGate({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const { status, onboarded, init } = useAuth();
  const appStatus = useAppStatus();
  const profile = useProfile(status === "authed" && onboarded);

  useEffect(() => init(), [init]);
  useTrackNavigation();

  const target = resolveRedirect(path, {
    status,
    onboarded,
    maintenance: appStatus.data?.maintenance ?? null,
    profileLoading: profile.isPending && profile.fetchStatus !== "idle",
    profileCompleted: profile.data ? profile.data.completed : null,
  });

  useEffect(() => {
    if (target && target !== "wait" && target !== path) {
      markReplace();
      router.replace(target);
    }
  }, [target, path, router]);

  if (target === "wait" || (target && target !== path)) {
    return <div className="min-h-dvh" style={{ background: "var(--neu-main)" }} aria-busy />;
  }
  return <>{children}</>;
}
