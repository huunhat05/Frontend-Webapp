"use client";

// Logic chờ thanh toán: poll trạng thái 3s, đếm ngược 1s, huỷ, sao chép, lưu QR.
// Chuyển nguyên từ PaymentScreen — không đổi thời gian, retry hay xử lý trạng thái.

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/components/Toast";
import { NeuButton } from "@/components/neu";
import { showDialog } from "@/components/overlay/overlay";
import { NeuDialogShell, TextButton } from "@/components/overlay/NeuDialogShell";
import { PendingCheckoutStore } from "@/components/pro/pendingCheckoutStore";
import { ProColors } from "@/components/pro/ProBadge";
import { goBack } from "@/components/pro/ScreenAppBar";
import { subscriptionApi } from "@/lib/api/endpoints";
import { tokenStorage } from "@/lib/api/tokens";
import { localDeadline, PAYMENT_METHOD, type CheckoutSession, type CheckoutStatus } from "@/lib/api/models";
import { NeuTones } from "@/lib/neu";
import { qk, queryClient } from "@/lib/query";
import { Routes } from "@/lib/routes";
import { canExportQr, renderQrPng, saveQrImage } from "@/lib/qrExport";
import { Colors } from "@/lib/colors";

/** Quá hạn theo đồng hồ máy vẫn tiếp tục hỏi server (nguồn sự thật) trong khoảng này. */
const OVERDUE_GRACE_MS = 2 * 60 * 1000;

interface Flags {
  paid: boolean;
  checking: boolean;
  cancelling: boolean;
  dialogOpen: boolean;
  unmounted: boolean;
  status: CheckoutStatus;
  closeDialog: (() => void) | null;
  poll: ReturnType<typeof setInterval> | null;
  tick: ReturnType<typeof setInterval> | null;
}

export function usePaymentCheckout(s: CheckoutSession) {
  const router = useRouter();
  const [status, setStatus] = useState<CheckoutStatus>("PENDING");
  const [leftMs, setLeftMs] = useState(() => Math.max(0, localDeadline(s).getTime() - Date.now()));
  const [overdue, setOverdue] = useState(false);
  const [checking, setChecking] = useState(false);
  const [savingQr, setSavingQr] = useState(false);
  const [, rerender] = useState(0);
  // Ảnh QR vẽ sẵn lúc mở màn: iOS chỉ cho mở bảng chia sẻ ngay trong lượt bấm,
  // vẽ xong mới share thì có thể đã mất "user activation".
  const qrPng = useRef<Promise<Blob> | null>(null);
  const f = useRef<Flags>({
    paid: false,
    checking: false,
    cancelling: false,
    dialogOpen: false,
    unmounted: false,
    status: "PENDING",
    closeDialog: null,
    poll: null,
    tick: null,
  });

  function stopTimers() {
    if (f.current.poll) clearInterval(f.current.poll);
    if (f.current.tick) clearInterval(f.current.tick);
    f.current.poll = null;
    f.current.tick = null;
  }

  function startTimers() {
    stopTimers();
    f.current.tick = setInterval(() => latest.current.updateLeft(), 1000);
    f.current.poll = setInterval(() => latest.current.checkStatus(false), 3000);
  }

  /** Đóng dialog xác nhận huỷ (nếu đang mở) để không đè lên màn kế tiếp. */
  function closeCancelDialog() {
    f.current.closeDialog?.();
    f.current.closeDialog = null;
  }

  function updateLeft() {
    const m = f.current;
    if (m.paid || m.status !== "PENDING") return;
    const diff = localDeadline(s).getTime() - Date.now();
    const od = diff <= 0;
    setLeftMs(od ? 0 : diff);
    setOverdue(od);
    // Không dừng poll chỉ vì đếm ngược về 0 (đồng hồ máy có thể lệch): chờ
    // server báo expired, quá grace mà vẫn im lặng mới tự coi là hết hạn.
    if (od && Math.abs(diff) > OVERDUE_GRACE_MS) {
      stopTimers();
      closeCancelDialog();
      PendingCheckoutStore.clear(s.id);
      m.status = "EXPIRED";
      setStatus("EXPIRED");
    }
  }

  /** Rời màn: có màn trước thì lùi, không (vd khôi phục sau reload) thì về chọn gói. */
  function leave() {
    goBack(router, `${Routes.proCheckout}?cycle=${s.cycle}`);
  }

  async function checkStatus(manual: boolean) {
    const m = f.current;
    if (m.checking || m.cancelling || m.paid || m.status !== "PENDING") return;
    m.checking = true;
    if (manual) setChecking(true);
    try {
      const st = await subscriptionApi.checkoutStatus(s.id);
      if (m.unmounted) return;
      if (st === "PAID") {
        m.paid = true;
        stopTimers();
        PendingCheckoutStore.clear(s.id);
        closeCancelDialog();
        try {
          await queryClient.fetchQuery({ queryKey: qk.entitlements, queryFn: subscriptionApi.entitlements, staleTime: 0 });
        } catch {}
        if (!m.unmounted) router.replace(`${Routes.proSuccess}?cycle=${s.cycle}`);
        return;
      }
      if (st !== "PENDING") {
        stopTimers();
        closeCancelDialog();
        PendingCheckoutStore.clear(s.id);
        m.status = st;
        setStatus(st);
      } else if (manual) {
        toast.info("Chưa nhận được thanh toán. Nếu đã chuyển, vui lòng đợi thêm ít phút.");
      }
    } catch {
      if (manual && !m.unmounted) toast.error("Không kiểm tra được, vui lòng thử lại.");
    } finally {
      m.checking = false;
      if (manual && !m.unmounted) setChecking(false);
    }
  }

  async function cancel() {
    const m = f.current;
    if (m.cancelling || m.dialogOpen || m.paid) return;
    m.dialogOpen = true;
    const ok = await showDialog<boolean>((close) => {
      m.closeDialog = () => close(false);
      return (
        <NeuDialogShell
          icon="close_rounded"
          iconTone={NeuTones.warningSoft}
          iconColor={Colors.warningInk}
          title="Huỷ giao dịch?"
          message="Nếu bạn ĐÃ chuyển khoản, đừng huỷ — Snaf sẽ tự kích hoạt Pro khi nhận được tiền."
          actions={
            <>
              <NeuButton onClick={() => close(true)} tone="secondaryButton" height={48}>
                <span className="font-baloo text-[16px] font-bold">Huỷ giao dịch</span>
              </NeuButton>
              <div style={{ height: 4 }} />
              <TextButton className="w-full" color={ProColors.violet} onClick={() => close(false)}>
                Tiếp tục thanh toán
              </TextButton>
            </>
          }
        />
      );
    });
    m.closeDialog = null;
    m.dialogOpen = false;
    // Đã thanh toán (hoặc đang chuyển sang màn thành công) trong lúc mở dialog -> không huỷ.
    if (ok !== true || m.unmounted || m.paid) return;
    m.cancelling = true;
    stopTimers();
    try {
      const st = await subscriptionApi.cancelCheckout(s.id);
      if (st === "PENDING") throw new Error("checkout still pending");
      PendingCheckoutStore.clear(s.id);
      if (m.unmounted || m.paid) return;
      if (st === "PAID") {
        // Tiền về đúng lúc bấm huỷ → server giữ đơn đã thanh toán, không phải huỷ.
        m.paid = true;
        try {
          await queryClient.fetchQuery({ queryKey: qk.entitlements, queryFn: subscriptionApi.entitlements, staleTime: 0 });
        } catch {}
        if (!m.unmounted) router.replace(`${Routes.proSuccess}?cycle=${s.cycle}`);
        return;
      }
      leave();
    } catch {
      if (m.unmounted) return;
      toast.error("Không huỷ được giao dịch, vui lòng thử lại.");
      // Giữ người dùng ở lại màn hình: bật lại đếm ngược + kiểm tra trạng thái.
      if (m.status === "PENDING" && !m.paid) startTimers();
    } finally {
      m.cancelling = false;
      if (!m.unmounted) rerender((n) => n + 1);
    }
  }

  async function copy(label: string, value: string, mode: "digits" | "plain" = "plain") {
    const text = mode === "digits" ? value.replace(/\D/g, "") : value;
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`Đã sao chép ${label}`);
    } catch {
      toast.error("Không sao chép được, vui lòng thử lại.");
    }
  }

  function qrBlob() {
    if (!qrPng.current) {
      const p = renderQrPng(s);
      qrPng.current = p;
      p.catch(() => {
        if (qrPng.current === p) qrPng.current = null; // lần bấm sau vẽ lại
      });
    }
    return qrPng.current;
  }

  /** Tải ảnh QR + thông tin chuyển khoản về máy để chọn trong app ngân hàng. */
  async function saveQr() {
    if (savingQr) return;
    setSavingQr(true);
    try {
      const result = await saveQrImage(await qrBlob(), `snaf-qr-${s.id}.png`);
      if (result === "saved") toast.success("Đã tải mã QR về máy");
      else if (result === "shared") toast.success("Đã lưu mã QR");
    } catch {
      toast.error("Không tải được mã QR, vui lòng chụp màn hình.");
    } finally {
      if (!f.current.unmounted) setSavingQr(false);
    }
  }

  function openGateway() {
    if (!s.redirectUrl) return;
    // "noopener" làm window.open luôn trả null → tự cắt opener thay vào đó.
    const w = window.open(s.redirectUrl, "_blank");
    if (w) w.opener = null;
    else toast.error("Không mở được trang thanh toán.");
  }

  // Hàm mới nhất cho timer/listener (cập nhật sau mỗi lần render).
  const latest = useRef({ updateLeft, checkStatus });
  useEffect(() => {
    latest.current = { updateLeft, checkStatus };
  });

  useEffect(() => {
    const m = f.current;
    m.unmounted = false;
    // Quay lại từ app ngân hàng (hoặc tab web hiện lại) → hỏi ngay.
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      latest.current.updateLeft();
      latest.current.checkStatus(false);
    };
    document.addEventListener("visibilitychange", onVisible);
    PendingCheckoutStore.save(s, tokenStorage.accountId());
    latest.current.updateLeft();
    startTimers();
    // Vừa khôi phục sau reload: biết ngay đơn còn sống hay đã xong.
    latest.current.checkStatus(false);
    if (PAYMENT_METHOD[s.method].showsQr && canExportQr(s)) qrBlob();
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      stopTimers();
      m.unmounted = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ chạy lúc mount (theo key = id đơn)
  }, []);

  return { status, leftMs, overdue, checking, savingQr, leave, cancel, checkStatus, copy, saveQr, openGateway };
}
