"use client";

// Mở lời mời đánh giá khi đã "đến lúc" (xem lib/reviewPrompt) và người dùng
// đang ở trang chủ — chờ toast "Đã lưu bữa ăn" xong mới hiện, không chồng lên.

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { reviewApi } from "@/lib/api/endpoints";
import { qk, queryClient } from "@/lib/query";
import { isReviewPromptEligible, markReviewed, reviewPromptEmail, useReviewPromptDue } from "@/lib/reviewPrompt";
import { Routes } from "@/lib/routes";
import { useOverlays } from "@/components/overlay/overlay";
import { showReviewSheet } from "./ReviewSheet";

const DELAY_MS = 1800;

export function ReviewPromptHost() {
  const due = useReviewPromptDue((s) => s.due);
  const path = usePathname();
  // Đang có sheet/dialog khác → chờ nó đóng rồi mới mời (effect chạy lại).
  const overlayOpen = useOverlays((s) => s.stack.length > 0);

  useEffect(() => {
    if (!due || overlayOpen || !path.startsWith(Routes.mainHome)) return;
    let cancelled = false;
    const t = setTimeout(async () => {
      const email = reviewPromptEmail();
      // Đã đánh giá ở máy khác → ghi nhận, không hỏi.
      const mine = await queryClient
        .fetchQuery({ queryKey: qk.review, queryFn: reviewApi.mine })
        .catch(() => undefined);
      if (cancelled || reviewPromptEmail() !== email) return;
      if (mine === undefined) return; // lỗi mạng: lần lưu sau thử lại
      if (mine) return markReviewed(email);
      if (useOverlays.getState().stack.length || !isReviewPromptEligible()) return;
      void showReviewSheet({ mode: "prompt" });
    }, DELAY_MS);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [due, overlayOpen, path]);

  return null;
}
