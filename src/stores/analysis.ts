"use client";

// Phân tích ảnh món ăn chạy NỀN: job sống ngoài màn kết quả nên user rời màn
// (về trang chủ, xem thống kê...) thì AI vẫn chạy và kết quả không mất.
// Lúc bắt đầu, job nhận luôn ảnh từ useCapture (gỡ khỏi capture mà không thu
// hồi URL) để màn camera không hiện lại ảnh cũ / không xoá mất ảnh của job.
// AnalysisIndicator (pill nổi) theo dõi store này khi user ở màn khác.

import { create } from "zustand";
import { ApiError } from "@/lib/api/client";
import { nutritionApi } from "@/lib/api/endpoints";
import type { FoodAnalysisResult, MealType } from "@/lib/api/models";
import { markQuotaExhausted, qk, queryClient } from "@/lib/query";
import { useCapture } from "./capture";

export type AnalysisStatus = "analyzing" | "success" | "noFood" | "error";

export interface AnalysisJob {
  id: number;
  blob: Blob;
  url: string;
  note: string;
  mealType: MealType;
  status: AnalysisStatus;
  result: FoodAnalysisResult | null;
  error: ApiError | null;
  startedAt: number;
  /** User đã xem kết quả trên màn kết quả (pill thôi hiện). */
  seen: boolean;
}

interface AnalysisState {
  job: AnalysisJob | null;
  /** Bắt đầu (hoặc chạy lại) phân tích. Job cũ (nếu có, khác ảnh) bị thay. */
  start: (input: { blob: Blob; url: string; note: string; mealType: MealType }) => void;
  markSeen: () => void;
  /** Trả ảnh của job về capture (màn kết quả quay lại bước nhập ghi chú), bỏ job. */
  restoreToCapture: () => void;
  /** Bỏ job + thu hồi URL ảnh (lưu xong, chụp lại, đăng xuất). */
  clear: () => void;
}

let nextId = 1;

export const useAnalysis = create<AnalysisState>((set, get) => ({
  job: null,

  start({ blob, url, note, mealType }) {
    const old = get().job;
    if (old && old.url !== url) URL.revokeObjectURL(old.url);
    // Ảnh đang nằm trong capture → chuyển quyền sở hữu sang job.
    const cap = useCapture.getState();
    if (cap.url === url) useCapture.setState({ blob: null, url: null, confirmed: false });

    const id = nextId++;
    set({
      job: { id, blob, url, note, mealType, status: "analyzing", result: null, error: null, startedAt: Date.now(), seen: false },
    });
    const finish = (patch: Partial<AnalysisJob>) => {
      const cur = get().job;
      if (cur?.id === id) set({ job: { ...cur, ...patch } }); // job đã bị thay/xoá → bỏ kết quả
    };

    nutritionApi
      .analyzeImage(blob, { note, mealType })
      .then((result) => {
        // Cập nhật "còn x lượt" — chạy ngầm.
        queryClient.invalidateQueries({ queryKey: qk.entitlements });
        finish({ status: result.food ? "success" : "noFood", result });
      })
      .catch((e: unknown) => {
        const error = e instanceof ApiError ? e : new ApiError("unknown_error", "Có lỗi xảy ra, vui lòng thử lại.");
        if (error.code === "ai_daily_limit_exceeded") markQuotaExhausted("photo");
        finish({ status: "error", error });
      });
  },

  markSeen() {
    const cur = get().job;
    if (cur && !cur.seen && cur.status !== "analyzing") set({ job: { ...cur, seen: true } });
  },

  restoreToCapture() {
    const cur = get().job;
    if (!cur) return;
    const cap = useCapture.getState();
    if (cap.url && cap.url !== cur.url) URL.revokeObjectURL(cap.url);
    // Không thu hồi URL: ảnh chuyển chủ sang capture.
    useCapture.setState({ blob: cur.blob, url: cur.url, confirmed: true });
    set({ job: null });
  },

  clear() {
    const cur = get().job;
    if (cur) URL.revokeObjectURL(cur.url);
    set({ job: null });
  },
}));
