"use client";

// Trạng thái đăng nhập + onboarding — tương đương AuthNotifier và
// OnboardingNotifier của bản Flutter. "loading" chỉ tồn tại trước khi đọc
// localStorage ở client (lần render đầu).

import { create } from "zustand";
import { authApi } from "@/lib/api/endpoints";
import { onForceLogout } from "@/lib/api/client";
import { prefs, tokenStorage } from "@/lib/api/tokens";
import { queryClient } from "@/lib/query";
import { closeAllOverlays } from "@/components/overlay/overlay";
import { useAnalysis } from "./analysis";
import { useCoach } from "./coach";
import { resetReviewPrompt } from "@/lib/reviewPrompt";

type Status = "loading" | "authed" | "guest";

const ONBOARDING_KEY = "hasCompletedOnboarding";

interface AuthState {
  status: Status;
  email: string | null;
  onboarded: boolean;
  init: () => void;
  login: (email: string, password: string) => Promise<void>;
  loginWithGoogle: (idToken: string, email: string | null) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  logout: () => Promise<void>;
  completeOnboarding: () => void;
}

export const useAuth = create<AuthState>((set, get) => ({
  status: "loading",
  email: null,
  onboarded: false,

  init() {
    if (get().status !== "loading") return;
    set({
      status: tokenStorage.hasToken() ? "authed" : "guest",
      email: tokenStorage.email(),
      onboarded: prefs.get(ONBOARDING_KEY) === "true",
    });
  },

  async login(email, password) {
    await authApi.login(email, password);
    queryClient.clear();
    set({ status: "authed", email });
  },

  async loginWithGoogle(idToken, email) {
    await authApi.loginWithGoogle(idToken, email);
    queryClient.clear();
    set({ status: "authed", email: tokenStorage.email() });
  },

  // Backend thu hồi mọi phiên sau khi đổi mật khẩu → tự đăng xuất cục bộ.
  async changePassword(currentPassword, newPassword) {
    await authApi.changePassword(currentPassword, newPassword);
    await get().logout();
  },

  async logout() {
    try {
      await authApi.logout();
    } finally {
      try {
        window.google?.accounts.id.disableAutoSelect();
      } catch {}
      closeAllOverlays();
      useAnalysis.getState().clear();
      resetReviewPrompt();
      useCoach.getState().reset();
      queryClient.clear();
      set({ status: "guest", email: null });
    }
  },

  completeOnboarding() {
    prefs.set(ONBOARDING_KEY, "true");
    set({ onboarded: true });
  },
}));

// Refresh token thất bại ở tầng HTTP → đồng bộ trạng thái về "guest".
if (typeof window !== "undefined") {
  onForceLogout(() => {
    closeAllOverlays();
    useAnalysis.getState().clear();
    resetReviewPrompt();
    useCoach.getState().reset();
    queryClient.clear();
    useAuth.setState({ status: "guest", email: null });
  });

  // Đăng nhập/đăng xuất ở tab khác → đồng bộ tab này (sự kiện storage chỉ
  // bắn ở các tab KHÁC tab vừa ghi).
  window.addEventListener("storage", (e) => {
    if (e.key !== null && e.key !== "snaf_access_token") return;
    const { status } = useAuth.getState();
    if (status === "loading") return;
    const has = tokenStorage.hasToken();
    if (!has && status === "authed") {
      closeAllOverlays();
      useAnalysis.getState().clear();
      resetReviewPrompt();
      useCoach.getState().reset();
      queryClient.clear();
      useAuth.setState({ status: "guest", email: null });
    } else if (has && status === "guest") {
      queryClient.clear();
      useAuth.setState({ status: "authed", email: tokenStorage.email() });
    }
  });
}
