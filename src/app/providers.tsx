"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "motion/react";
import { queryClient } from "@/lib/query";
import { captureAttribution } from "@/lib/attribution";
import { AppGate } from "@/components/AppGate";
import { Toaster } from "@/components/Toast";
import { AppStatusDialogs } from "@/components/app-status/AppStatusDialogs";
import { OverlayHost } from "@/components/overlay/overlay";
import { AnalysisIndicator } from "@/components/nutrition/AnalysisIndicator";
import { ReviewPromptHost } from "@/components/review/ReviewPromptHost";

// Đọc utm_* / sc trên URL ngay khi bundle chạy — trước mọi effect (AppGate
// chuyển trang sẽ làm mất query string).
if (typeof window !== "undefined") captureAttribution();

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      {/* Tôn trọng "giảm chuyển động" của hệ điều hành cho mọi animation motion. */}
      <MotionConfig reducedMotion="user">
        <AppGate>{children}</AppGate>
        <AnalysisIndicator />
        <ReviewPromptHost />
        <AppStatusDialogs />
        <OverlayHost />
        <Toaster />
      </MotionConfig>
    </QueryClientProvider>
  );
}
