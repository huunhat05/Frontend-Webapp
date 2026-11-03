"use client";

// Bước 2b: chờ thanh toán — port payment_screen.dart (PaymentRoute +
// PaymentScreen). Session được CheckoutScreen lưu vào PendingCheckoutStore
// (thay cho GoRouter `extra`); reload trang thì khôi phục từ chính store đó,
// không có gì để khôi phục thì quay về chọn gói.
//
// - Chuyển khoản QR: hiện VietQR + thông tin chuyển khoản (sao chép được),
//   đếm ngược hạn mã, tự kiểm tra trạng thái mỗi 3 giây.
// - Cổng khác (MoMo/VNPay, chưa mở cho người dùng): nút mở trang của cổng.

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Spinner } from "@/components/neu";
import { DesktopFrame } from "@/components/nav/MainShell";
import { TextButton } from "@/components/overlay/NeuDialogShell";
import { PendingCheckoutStore } from "@/components/pro/pendingCheckoutStore";
import { ProColors } from "@/components/pro/ProBadge";
import { PaymentView } from "@/components/payment/PaymentView";
import { ApiError } from "@/lib/api/client";
import { subscriptionApi } from "@/lib/api/endpoints";
import { tokenStorage } from "@/lib/api/tokens";
import type { CheckoutSession } from "@/lib/api/models";
import { NeuTones } from "@/lib/neu";
import { qk, queryClient } from "@/lib/query";
import { Routes } from "@/lib/routes";
import { Colors } from "@/lib/colors";

export function PaymentScreen() {
  const router = useRouter();
  const [session, setSession] = useState<CheckoutSession | null>(null);
  const [restoreFailed, setRestoreFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  // Không hiện thông tin chuyển khoản đã lưu trước khi server xác nhận đơn
  // thuộc tài khoản này và còn chờ (bản ghi cũ chưa có accountId cũng qua đây).
  useEffect(() => {
    let alive = true;
    const stored = PendingCheckoutStore.load(tokenStorage.accountId());
    if (!stored) {
      router.replace(Routes.pro);
      return;
    }
    subscriptionApi.checkoutStatus(stored.id).then(
      async (st) => {
        if (!alive) return;
        if (st === "PENDING") {
          setSession(stored);
          return;
        }
        PendingCheckoutStore.clear(stored.id);
        if (st === "PAID") {
          try {
            await queryClient.fetchQuery({ queryKey: qk.entitlements, queryFn: subscriptionApi.entitlements, staleTime: 0 });
          } catch {}
          if (alive) router.replace(`${Routes.proSuccess}?cycle=${stored.cycle}`);
          return;
        }
        router.replace(Routes.pro);
      },
      (e) => {
        if (!alive) return;
        if (e instanceof ApiError && e.code === "checkout_not_found") {
          PendingCheckoutStore.clear(stored.id);
          router.replace(Routes.pro);
          return;
        }
        setRestoreFailed(true);
      },
    );
    return () => {
      alive = false;
    };
  }, [router, attempt]);

  if (restoreFailed) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-2 px-4 text-center" style={{ background: NeuTones.mainWhite.base }}>
        <span className="text-[15px]">Không kiểm tra được giao dịch. Vui lòng thử lại.</span>
        <TextButton
          color={ProColors.violet}
          onClick={() => {
            setRestoreFailed(false);
            setAttempt((n) => n + 1);
          }}
        >
          Thử lại
        </TextButton>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="flex min-h-dvh items-center justify-center" style={{ background: NeuTones.mainWhite.base }}>
        <Spinner size={40} color={Colors.primary} stroke={4} />
      </div>
    );
  }
  // key theo id: đổi đơn thì dựng lại state (timer, trạng thái).
  return (
    <DesktopFrame navIndex={-1}>
      <PaymentView key={session.id} session={session} />
    </DesktopFrame>
  );
}
