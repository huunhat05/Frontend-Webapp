"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/icons/Icon";
import { NeuButton, NeuCard } from "@/components/neu";
import { useAppStatus } from "@/lib/query";
import { NeuDepth, NeuTones } from "@/lib/neu";
import { Routes } from "@/lib/routes";
import { Colors } from "@/lib/colors";

/**
 * Màn chặn toàn màn hình khi bảo trì. AppGate lo điều hướng tới đây; khi
 * allowLogin = true vẫn cho vào /auth/* qua nút "Đăng nhập" bên dưới.
 *
 * Tự kiểm tra lại ~30s/lần (lệch ngẫu nhiên ±5s để user không ùa vào cùng lúc khi
 * tắt bảo trì) và chỉ khi tab đang hiện. Hết bảo trì → AppGate tự đưa về app.
 */
const RECHECK_MS = 30_000;
const JITTER_MS = 5_000;

function useMaintenanceRecheck(recheck: () => void) {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const schedule = () => {
      clearTimeout(timer);
      if (document.visibilityState !== "visible") return;
      timer = setTimeout(() => {
        recheck();
        schedule();
      }, RECHECK_MS + (Math.random() * 2 - 1) * JITTER_MS);
    };
    // Quay lại tab: useAppStatus đã tự refetch (refetchOnWindowFocus), chỉ cần hẹn lại.
    document.addEventListener("visibilitychange", schedule);
    schedule();
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [recheck]);
}
export function MaintenanceScreen() {
  const router = useRouter();
  const status = useAppStatus();
  const { refetch } = status;
  const maintenance = status.data?.maintenance;
  // refetch của React Query giữ nguyên tham chiếu giữa các lần render.
  useMaintenanceRecheck(refetch);
  const message = maintenance?.message;
  const allowLogin = maintenance?.allowLogin ?? false;

  return (
    <main
      className="min-h-dvh bg-white"
      style={{
        paddingTop: "env(safe-area-inset-top)",
        paddingBottom: "env(safe-area-inset-bottom)",
        paddingLeft: "env(safe-area-inset-left)",
        paddingRight: "env(safe-area-inset-right)",
      }}
    >
      {/* Màn rộng: giới hạn 520px cho card (mobile không đổi). */}
      <div className="mx-auto flex min-h-dvh w-full max-w-[520px] items-center">
        <div className="w-full" style={{ padding: "24px" }}>
          <NeuCard padding="32px 24px 28px" className="flex flex-col items-center text-center">
            {/* Icon — khối neu vàng nhạt */}
            <div style={{ paddingBottom: NeuDepth.l }}>
              <div
                className="flex items-center justify-center"
                style={{ width: 96, height: 96, borderRadius: 28, background: NeuTones.warningSoft.base }}
              >
                <Icon name="construction_rounded" size={48} color={Colors.warning} />
              </div>
            </div>
            <div style={{ height: 22 }} />

            <h1 className="font-baloo text-[26px] font-bold leading-[1.2] text-ink">Đang bảo trì</h1>
            <div style={{ height: 10 }} />

            <p className="whitespace-pre-line font-inter text-[15px] leading-[1.6] text-ink-2">
              {message ?? "Hệ thống đang được nâng cấp để phục vụ bạn tốt hơn.\nVui lòng quay lại sau."}
            </p>

            <div style={{ height: 28 }} />
            <NeuButton onClick={() => void refetch()} loading={status.isFetching} tone="mainWhite" height={48}>
              <Icon name="refresh_rounded" size={18} />
              <span className="font-baloo text-[16px] font-bold">Thử lại</span>
            </NeuButton>
            <p className="mt-2 font-inter text-[12.5px] text-ink-2">Tự kiểm tra lại mỗi 30 giây</p>

            {/* allowLogin = true: admin muốn người dùng vẫn đăng nhập được */}
            {allowLogin && (
              <>
                <div style={{ height: 12 }} />
                <NeuButton onClick={() => router.push(Routes.authLogin)} tone="primary" height={50}>
                  <Icon name="login_rounded" size={18} />
                  <span className="font-baloo text-[16px] font-bold">Đăng nhập</span>
                </NeuButton>
              </>
            )}
          </NeuCard>
        </div>
      </div>
    </main>
  );
}
