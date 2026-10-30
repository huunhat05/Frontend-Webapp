"use client";

// Bước 2b: chờ thanh toán — port payment_screen.dart (PaymentRoute +
// PaymentScreen). Session được CheckoutScreen lưu vào PendingCheckoutStore
// (thay cho GoRouter `extra`); reload trang thì khôi phục từ chính store đó,
// không có gì để khôi phục thì quay về chọn gói.
//
// - Chuyển khoản QR: hiện VietQR + thông tin chuyển khoản (sao chép được),
//   đếm ngược hạn mã, tự kiểm tra trạng thái mỗi 3 giây.
// - Cổng khác (MoMo/VNPay, chưa mở cho người dùng): nút mở trang của cổng.

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "@/components/Toast";
import { Icon } from "@/components/icons/Icon";
import { DesktopFrame } from "@/components/nav/MainShell";
import { NeuButton, NeuCard, NeuSurface, Spinner } from "@/components/neu";
import { showDialog } from "@/components/overlay/overlay";
import { NeuDialogShell, TextButton } from "@/components/overlay/NeuDialogShell";
import { PendingCheckoutStore } from "@/components/pro/pendingCheckoutStore";
import { ProBadge, ProColors } from "@/components/pro/ProBadge";
import { goBack } from "@/components/pro/ScreenAppBar";
import { CheckoutSteps, PaymentMethodLogo, ProNote, ProPage, ProSectionTitle } from "@/components/pro/ProWidgets";
import { ApiError } from "@/lib/api/client";
import { subscriptionApi } from "@/lib/api/endpoints";
import { tokenStorage } from "@/lib/api/tokens";
import { BILLING, localDeadline, PAYMENT_METHOD, type CheckoutSession, type CheckoutStatus } from "@/lib/api/models";
import { formatVnd } from "@/lib/format";
import { NeuDepth, NeuTones } from "@/lib/neu";
import { qk, queryClient } from "@/lib/query";
import { Routes } from "@/lib/routes";
import { useBreakpoint } from "@/lib/useBreakpoint";
import { canExportQr, renderQrPng, saveQrImage } from "@/lib/qrExport";

/** Quá hạn theo đồng hồ máy vẫn tiếp tục hỏi server (nguồn sự thật) trong khoảng này. */
const OVERDUE_GRACE_MS = 2 * 60 * 1000;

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
        <Spinner size={40} color="#4F46E5" stroke={4} />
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

function PaymentView({ session: s }: { session: CheckoutSession }) {
  const router = useRouter();
  const { isMobile } = useBreakpoint();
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
          iconColor="#92650A"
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

  const ended = status !== "PENDING";
  const showsQr = PAYMENT_METHOD[s.method].showsQr;

  return (
    <ProPage title="Thanh toán" onBack={ended ? leave : cancel}>
      {(wide) => {
        const mm = String(Math.floor(leftMs / 60000) % 60).padStart(2, "0");
        const ss = String(Math.floor(leftMs / 1000) % 60).padStart(2, "0");
        const pill = <WaitingPill text={overdue ? "Đang kiểm tra..." : `Đang chờ thanh toán · ${mm}:${ss}`} />;

        const main = ended ? (
          <EndedCard status={status} onRetry={leave} />
        ) : showsQr ? (
          <NeuCard radius={28} padding="22px 22px 20px">
            <div className="flex items-center">
              <h2 className="font-baloo text-[18px] font-bold" style={{ color: ProColors.ink }}>
                Quét mã để thanh toán
              </h2>
              <span className="flex-1" />
              <ProBadge fontSize={10} />
            </div>
            <div
              className="mx-auto mt-4"
              style={{ width: "fit-content", padding: 14, background: "#fff", borderRadius: 22, border: "1.5px solid #E4D6FA" }}
            >
              <div role="img" aria-label={`Mã QR chuyển khoản ${formatVnd(s.amount)}`}>
                <QrView session={s} size={wide ? 260 : 220} onRetry={leave} />
              </div>
            </div>
            <div className="mt-3.5 text-center font-baloo text-[30px] font-extrabold leading-none" style={{ color: ProColors.ink }}>
              {formatVnd(s.amount)}
            </div>
            <div className="mt-1 text-center font-inter text-[12.5px]" style={{ color: ProColors.muted }}>
              Snaf Pro · {BILLING[s.cycle].label}
            </div>
            {s.originalAmount > s.amount && <DiscountPill session={s} />}
            <div className="mt-3.5 flex justify-center">{pill}</div>
            {canExportQr(s) && (
              <div className="mt-4">
                <NeuButton
                  onClick={savingQr ? undefined : saveQr}
                  loading={savingQr}
                  tone="secondaryButton"
                  height={48}
                >
                  <span className="inline-flex items-center gap-2">
                    <Icon name="download_rounded" size={20} color={ProColors.violet} />
                    <span className="font-baloo text-[16px] font-bold">Tải mã QR về máy</span>
                  </span>
                </NeuButton>
              </div>
            )}
          </NeuCard>
        ) : (
          <NeuCard radius={28} padding={24}>
            <div className="flex flex-col items-center">
              <PaymentMethodLogo method={s.method} size={64} />
              <h2 className="mt-4 font-baloo text-[20px] font-bold" style={{ color: ProColors.ink }}>
                Thanh toán qua {PAYMENT_METHOD[s.method].title}
              </h2>
              <div className="mt-1.5 font-baloo text-[30px] font-extrabold" style={{ color: ProColors.violet }}>
                {formatVnd(s.amount)}
              </div>
              <div className="mt-3.5">{pill}</div>
              <div className="mt-5 w-full">
                <NeuButton onClick={openGateway} tone="violet" height={52}>
                  <span className="font-baloo text-[16px] font-bold">Mở {PAYMENT_METHOD[s.method].title} để thanh toán</span>
                </NeuButton>
              </div>
              <p className="mt-3 text-center font-inter text-[12.5px] leading-[1.45]" style={{ color: ProColors.muted }}>
                Thanh toán xong, quay lại trang này — Pro sẽ được kích hoạt tự động.
              </p>
            </div>
          </NeuCard>
        );

        const side = (
          <SidePanel
            session={s}
            ended={ended}
            checking={checking}
            onPhone={isMobile}
            onCheck={() => checkStatus(true)}
            onCancel={cancel}
            onCopy={copy}
          />
        );

        return (
          <div style={{ padding: `4px ${wide ? 32 : 20}px 28px` }}>
            <div className="mx-auto flex flex-col" style={{ maxWidth: wide ? 980 : 560 }}>
              <CheckoutSteps current={1} />
              <div className="mt-5">
                {wide ? (
                  <div className="flex items-start">
                    <div className="shrink-0" style={{ width: 420 }}>
                      {main}
                    </div>
                    <div style={{ width: 28 }} />
                    <div className="min-w-0 flex-1">{side}</div>
                  </div>
                ) : (
                  <>
                    {main}
                    <div className="mt-5">{side}</div>
                  </>
                )}
              </div>
            </div>
          </div>
        );
      }}
    </ProPage>
  );
}

/**
 * Mã QR thật: ưu tiên ảnh [qrImageUrl] của backend; không có thì vẽ chuỗi
 * VietQR [qrPayload]; không có cả hai thì báo lỗi (không bao giờ vẽ QR giả).
 */
function QrView({ session, size, onRetry }: { session: CheckoutSession; size: number; onRetry: () => void }) {
  const payload = session.qrPayload;
  const url = session.qrImageUrl;
  const [img, setImg] = useState<{ url: string; state: "loading" | "ok" | "error" } | null>(null);

  if (url && url.trim()) {
    const state = img?.url === url ? img.state : "loading";
    if (state === "error") return <QrError size={size} onRetry={onRetry} />;
    return (
      <div className="relative" style={{ width: size, height: size }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={url}
          src={url}
          alt="Mã QR chuyển khoản"
          width={size}
          height={size}
          decoding="async"
          style={{ width: size, height: size, objectFit: "contain", opacity: state === "ok" ? 1 : 0 }}
          ref={(el) => {
            if (el && el.complete && el.naturalWidth > 0 && state === "loading") setImg({ url, state: "ok" });
          }}
          onLoad={() => setImg({ url, state: "ok" })}
          onError={() => setImg({ url, state: "error" })}
        />
        {state === "loading" && (
          <div className="absolute inset-0 flex items-center justify-center">
            <Spinner size={36} color="#4F46E5" stroke={2.5} />
          </div>
        )}
      </div>
    );
  }
  if (payload && payload.trim()) {
    return <QRCodeSVG value={payload} size={size} level="M" marginSize={0} fgColor={ProColors.ink} bgColor="#FFFFFF" />;
  }
  return <QrError size={size} onRetry={onRetry} />;
}

function QrError({ size, onRetry }: { size: number; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center" style={{ width: size, height: size }}>
      <Icon name="qr_code_2_rounded" size={40} color={ProColors.muted} />
      <p className="mt-2.5 text-center font-inter text-[13px] font-semibold" style={{ color: ProColors.ink }}>
        Không tải được mã QR
      </p>
      <TextButton className="mt-2.5" color={ProColors.violet} onClick={onRetry}>
        <span className="font-bold">Tạo mã mới</span>
      </TextButton>
    </div>
  );
}

/** Nhãn ưu đãi dưới số tiền: giá gốc gạch ngang + % giảm + số tiền tiết kiệm. */
function DiscountPill({ session: s }: { session: CheckoutSession }) {
  return (
    <div className="mt-2.5 flex justify-center">
      <span
        className="inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 font-inter text-[13px]"
        style={{ padding: "6px 12px", background: "#DCF0E7", borderRadius: 12, color: "#0A6B4B" }}
      >
        <Icon name="local_offer_rounded" size={16} color="#0A6B4B" />
        <span className="font-bold">Đã giảm {s.discountPercent}% lần nạp đầu</span>
        <span>
          · <span className="line-through">{formatVnd(s.originalAmount)}</span> · tiết kiệm{" "}
          {formatVnd(s.originalAmount - s.amount)}
        </span>
      </span>
    </div>
  );
}

function WaitingPill({ text }: { text: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="inline-flex items-center"
      style={{ padding: "8px 14px", background: "#FFF6E5", borderRadius: 20 }}
    >
      <motion.span
        aria-hidden
        animate={{ opacity: [0.3, 1] }}
        transition={{ duration: 1.1, ease: "linear", repeat: Infinity, repeatType: "reverse" }}
        style={{ width: 8, height: 8, borderRadius: "50%", background: ProColors.amber, display: "block" }}
      />
      <span className="ml-2 font-inter text-[12.5px] font-semibold" style={{ color: "#92650A", fontVariantNumeric: "tabular-nums" }}>
        {text}
      </span>
    </div>
  );
}

function SidePanel({
  session,
  ended,
  checking,
  onPhone,
  onCheck,
  onCancel,
  onCopy,
}: {
  session: CheckoutSession;
  ended: boolean;
  checking: boolean;
  onPhone: boolean;
  onCheck: () => void;
  onCancel: () => void;
  onCopy: (label: string, value: string, mode?: "digits" | "plain") => void;
}) {
  const qr = PAYMENT_METHOD[session.method].showsQr;
  return (
    <div className="flex flex-col">
      {qr && !ended && (
        <>
          <ProSectionTitle>Thông tin chuyển khoản</ProSectionTitle>
          <NeuCard radius={22} depth={5} padding="6px 16px">
            <InfoRow label="Ngân hàng" value={session.bankName ?? "—"} />
            <InfoRow
              label="Số tài khoản"
              value={session.accountNumber ?? "—"}
              onCopy={session.accountNumber == null ? undefined : () => onCopy("số tài khoản", session.accountNumber!, "digits")}
            />
            <InfoRow label="Chủ tài khoản" value={session.accountName ?? "—"} />
            <InfoRow label="Số tiền" value={formatVnd(session.amount)} onCopy={() => onCopy("số tiền", String(session.amount), "digits")} />
            <InfoRow
              label="Nội dung"
              value={session.transferNote ?? "—"}
              highlight
              onCopy={session.transferNote == null ? undefined : () => onCopy("nội dung chuyển khoản", session.transferNote!)}
              last
            />
          </NeuCard>
          <div className="mt-3">
            <ProNote icon="error_outline_rounded" text="Giữ nguyên nội dung chuyển khoản để được xác nhận tự động." />
          </div>
          <div className="mt-5">
            <ProSectionTitle>Cách thanh toán</ProSectionTitle>
            <Steps
              steps={[
                onPhone
                  ? 'Bấm "Tải mã QR về máy" (hoặc chụp màn hình), hoặc sao chép số tài khoản ở trên'
                  : "Mở app ngân hàng hoặc ví trên điện thoại",
                onPhone ? "Mở app ngân hàng → Quét QR → chọn ảnh mã QR vừa lưu" : "Chọn Quét QR và quét mã bên cạnh",
                "Kiểm tra số tiền, nội dung rồi xác nhận",
              ]}
            />
          </div>
        </>
      )}
      {!ended && (
        <div className="mt-5 flex flex-col">
          <NeuButton onClick={checking ? undefined : onCheck} loading={checking} tone="secondaryButton" height={50}>
            <span className="font-baloo text-[16px] font-bold">Tôi đã thanh toán</span>
          </NeuButton>
          <div style={{ height: 4 }} />
          <TextButton className="w-full" color={ProColors.muted} onClick={onCancel}>
            Huỷ giao dịch
          </TextButton>
        </div>
      )}
    </div>
  );
}

function InfoRow({
  label,
  value,
  onCopy,
  highlight = false,
  last = false,
}: {
  label: string;
  value: string;
  onCopy?: () => void;
  highlight?: boolean;
  last?: boolean;
}) {
  return (
    <div className="flex items-center" style={{ padding: "10px 0", borderBottom: last ? undefined : "1px solid #EDE8F4" }}>
      <span className="shrink-0 font-inter text-[12.5px]" style={{ width: 110, color: ProColors.muted }}>
        {label}
      </span>
      <span
        className="min-w-0 flex-1 break-words text-right font-inter text-[13.5px] font-bold"
        style={{ color: highlight ? ProColors.violet : ProColors.ink }}
      >
        {value}
      </span>
      {onCopy ? (
        <button
          type="button"
          aria-label={`Sao chép ${label.toLowerCase()}`}
          title="Sao chép"
          onClick={onCopy}
          className="flex shrink-0 items-center justify-center rounded-full transition-colors hover:bg-black/[0.05]"
          style={{ width: 44, height: 44, margin: "-6px 0 -6px 0", cursor: "pointer" }}
        >
          <Icon name="copy_rounded" size={17} color={ProColors.violet} />
        </button>
      ) : (
        <span style={{ width: 8 }} />
      )}
    </div>
  );
}

function Steps({ steps }: { steps: string[] }) {
  return (
    <ol className="flex flex-col">
      {steps.map((text, i) => (
        <li key={text} className="flex items-start" style={{ paddingBottom: 10 }}>
          <span
            className="flex shrink-0 items-center justify-center rounded-full font-inter text-[12px] font-bold"
            style={{ width: 24, height: 24, background: ProColors.softBg, color: ProColors.violet }}
          >
            {i + 1}
          </span>
          <span className="ml-3 min-w-0 flex-1 pt-[3px] font-inter text-[13.5px] leading-[1.4]" style={{ color: ProColors.ink }}>
            {text}
          </span>
        </li>
      ))}
    </ol>
  );
}

function EndedCard({ status, onRetry }: { status: CheckoutStatus; onRetry: () => void }) {
  const expired = status === "EXPIRED";
  return (
    <NeuCard radius={28} padding={24}>
      <div className="flex flex-col items-center">
        <NeuSurface
          tone={NeuTones.warningSoft}
          radius={20}
          depth={NeuDepth.m}
          flat
          width={64}
          height={64}
          className="flex items-center justify-center"
        >
          <Icon name={expired ? "timer_off_rounded" : "cancel_outlined"} size={30} color="#92650A" />
        </NeuSurface>
        <h2 className="mt-4 text-center font-baloo text-[20px] font-bold" style={{ color: ProColors.ink }}>
          {expired ? "Mã thanh toán đã hết hạn" : "Giao dịch đã bị huỷ"}
        </h2>
        <p className="mt-1.5 text-center font-inter text-[13px] leading-[1.5]" style={{ color: ProColors.muted }}>
          Nếu bạn đã chuyển khoản, Pro vẫn sẽ được kích hoạt khi hệ thống nhận được tiền. Nếu chưa, hãy tạo mã mới.
        </p>
        <div className="mt-5 w-full">
          <NeuButton onClick={onRetry} tone="violet" height={50}>
            <span className="font-baloo text-[16px] font-bold">Tạo mã mới</span>
          </NeuButton>
        </div>
      </div>
    </NeuCard>
  );
}
