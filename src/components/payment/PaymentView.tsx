"use client";

// Khung hiển thị màn chờ thanh toán (QR / cổng khác + cột thông tin).

import { Icon } from "@/components/icons/Icon";
import { NeuButton, NeuCard } from "@/components/neu";
import { ProBadge, ProColors } from "@/components/pro/ProBadge";
import { CheckoutSteps, PaymentMethodLogo, ProPage } from "@/components/pro/ProWidgets";
import { BILLING, PAYMENT_METHOD, type CheckoutSession } from "@/lib/api/models";
import { formatVnd } from "@/lib/format";
import { useBreakpoint } from "@/lib/useBreakpoint";
import { canExportQr } from "@/lib/qrExport";
import { Colors } from "@/lib/colors";
import { DiscountPill, QrView, WaitingPill } from "./paymentParts";
import { EndedCard, SidePanel } from "./PaymentSidePanel";
import { usePaymentCheckout } from "./usePaymentCheckout";

export function PaymentView({ session: s }: { session: CheckoutSession }) {
  const { isMobile } = useBreakpoint();
  const { status, leftMs, overdue, checking, savingQr, leave, cancel, checkStatus, copy, saveQr, openGateway } =
    usePaymentCheckout(s);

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
              style={{ width: "fit-content", padding: 14, background: Colors.white, borderRadius: 22, border: `1.5px solid ${Colors.violetBorder}` }}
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
