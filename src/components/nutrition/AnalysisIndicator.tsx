"use client";

// Pill nổi báo tiến độ phân tích ảnh chạy nền khi user đang ở màn khác:
// đang chạy → "AI đang phân tích…"; xong → "Xem kết quả" (+ toast một lần).
// Chạm để mở màn kết quả. Ẩn ở chính màn kết quả và màn camera.

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Icon } from "@/components/icons/Icon";
import { Ring } from "@/components/camera/Ring";
import { toast } from "@/components/Toast";
import { NAV_ROUTES, Routes } from "@/lib/routes";
import { useBreakpoint } from "@/lib/useBreakpoint";
import { useAnalysis, type AnalysisStatus } from "@/stores/analysis";
import { useCapture } from "@/stores/capture";
import { Colors } from "@/lib/colors";

const COPY: Record<AnalysisStatus, { title: string; subtitle: string }> = {
  analyzing: { title: "AI đang phân tích món ăn…", subtitle: "Bạn cứ dùng app, xong sẽ báo" },
  success: { title: "Đã phân tích xong", subtitle: "Chạm để xem và lưu bữa ăn" },
  noFood: { title: "Không nhận ra món ăn", subtitle: "Chạm để xem chi tiết" },
  error: { title: "Phân tích chưa thành công", subtitle: "Chạm để thử lại" },
};

export function AnalysisIndicator() {
  const job = useAnalysis((s) => s.job);
  const path = usePathname();
  const router = useRouter();
  const { isWide } = useBreakpoint();
  const onResult = path.startsWith(Routes.mainNutrition);

  // Báo một lần khi job xong lúc user đang ở màn khác.
  const announced = useRef<number | null>(null);
  useEffect(() => {
    if (!job || job.status === "analyzing" || announced.current === job.id) return;
    announced.current = job.id;
    if (onResult) return;
    if (job.status === "success") toast.success("AI đã phân tích xong món ăn");
    else if (job.status === "error") toast.error("Phân tích ảnh chưa thành công");
  }, [job, onResult]);

  const visible =
    job != null &&
    !onResult &&
    !path.startsWith(Routes.mainCamera) &&
    !path.startsWith("/auth") &&
    (job.status === "analyzing" || !job.seen);

  const open = () => {
    // Ảnh mới chụp dở ở camera (nếu có) sẽ che job trên màn kết quả → bỏ.
    useCapture.getState().clearCapture();
    router.push(Routes.mainNutrition);
  };

  const inTabs = NAV_ROUTES.some((r) => r !== Routes.mainCamera && path.startsWith(r));
  const bottom = isWide
    ? "24px"
    : inTabs
      ? "calc(118px + env(safe-area-inset-bottom))"
      : "calc(20px + env(safe-area-inset-bottom))";

  return (
    <AnimatePresence>
      {visible && job && (
        <motion.div
          key="analysis-pill"
          className="fixed z-[45] flex"
          style={isWide ? { right: 24, bottom } : { left: 16, right: 16, bottom, justifyContent: "center" }}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16, transition: { duration: 0.15 } }}
          transition={{ type: "spring", stiffness: 380, damping: 30 }}
        >
          <div
            className="flex w-full items-center"
            style={{
              maxWidth: 360,
              gap: 10,
              padding: 8,
              paddingRight: 6,
              borderRadius: 22,
              background: "rgba(255,255,255,0.97)",
              border: "1px solid #ECE5F7",
              boxShadow: "0 10px 28px rgba(76,29,149,0.18), 0 2px 6px rgba(76,29,149,0.08)",
            }}
          >
            <button
              type="button"
              onClick={open}
              aria-live="polite"
              className="flex min-w-0 flex-1 cursor-pointer items-center text-left"
              style={{ gap: 10 }}
            >
              <span className="relative block shrink-0 overflow-hidden" style={{ width: 44, height: 44, borderRadius: 14 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={job.url} alt="" className="h-full w-full object-cover" />
                <span
                  className="absolute inset-0 flex items-center justify-center"
                  style={{
                    background:
                      job.status === "analyzing"
                        ? "rgba(43,36,64,0.45)"
                        : job.status === "success"
                          ? "rgba(22,163,74,0.55)"
                          : "rgba(185,28,28,0.5)",
                  }}
                >
                  {job.status === "analyzing" ? (
                    <Ring size={20} color={Colors.white} stroke={2.5} />
                  ) : (
                    <Icon name={job.status === "success" ? "check_rounded" : "priority_high_rounded"} size={22} color={Colors.white} />
                  )}
                </span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-inter text-[13.5px] font-bold" style={{ color: Colors.inkSoft }}>
                  {COPY[job.status].title}
                </span>
                <span className="block truncate font-inter text-[12px]" style={{ color: Colors.ink2 }}>
                  {COPY[job.status].subtitle}
                </span>
              </span>
              <Icon name="chevron_right_rounded" size={22} color={Colors.secondary} />
            </button>
            {job.status !== "analyzing" && (
              <button
                type="button"
                aria-label="Ẩn thông báo"
                onClick={() => useAnalysis.getState().markSeen()}
                className="flex shrink-0 cursor-pointer items-center justify-center rounded-full"
                style={{ width: 36, height: 36 }}
              >
                <Icon name="close_rounded" size={18} color={Colors.hint} />
              </button>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
