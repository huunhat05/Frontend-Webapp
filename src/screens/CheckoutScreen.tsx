"use client";

// Bước 2/3: xác nhận gói + chọn phương thức thanh toán — port checkout_screen.dart.
// Hiện chỉ có chuyển khoản VietQR (AVAILABLE_PAYMENT_METHODS).

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "@/components/Toast";
import { Icon } from "@/components/icons/Icon";
import { DesktopFrame } from "@/components/nav/MainShell";
import { NeuButton, NeuCard, NeuSegmented } from "@/components/neu";
import { PendingCheckoutStore } from "@/components/pro/pendingCheckoutStore";
import { ProColors, ProIconTile } from "@/components/pro/ProBadge";
import { CheckoutSteps, PaymentMethodLogo, ProBottomBar, ProNote, ProPage, ProSectionTitle } from "@/components/pro/ProWidgets";
import { ApiError } from "@/lib/api/client";
import { subscriptionApi } from "@/lib/api/endpoints";
import { tokenStorage } from "@/lib/api/tokens";
import {
  AVAILABLE_PAYMENT_METHODS,
  BILLING,
  PAYMENT_METHOD,
  perMonthOf,
  type BillingCycle,
  type PaymentMethod,
  type PlanPrice,
} from "@/lib/api/models";
import { formatVnd } from "@/lib/format";
import { NeuTones } from "@/lib/neu";
import { qk, queryClient, usePlanPricing } from "@/lib/query";
import { Routes } from "@/lib/routes";
import { Colors } from "@/lib/colors";

export function CheckoutScreen() {
  const raw = useSearchParams().get("cycle");
  const initial: BillingCycle = raw === "MONTHLY" || raw === "YEARLY" ? raw : "YEARLY";
  return <CheckoutBody initialCycle={initial} />;
}

function CheckoutBody({ initialCycle }: { initialCycle: BillingCycle }) {
  const router = useRouter();
  const [cycle, setCycle] = useState<BillingCycle>(initialCycle);
  const methods = AVAILABLE_PAYMENT_METHODS;
  const [method, setMethod] = useState<PaymentMethod>(methods[0]);
  const [submitting, setSubmitting] = useState(false);
  const pricing = usePlanPricing();
  const price = pricing.plans[cycle];

  async function pay() {
    if (submitting) return;
    setSubmitting(true);
    try {
      const session = await subscriptionApi.createCheckout(cycle, method);
      // Giá chốt ở server lúc tạo đơn — admin vừa bật/tắt ưu đãi thì báo cho user biết.
      if (session.amount !== price.amount) {
        toast.info(
          session.amount > price.amount
            ? `Ưu đãi đã kết thúc, giá hiện tại là ${formatVnd(session.amount)}.`
            : `Giá đã cập nhật: ${formatVnd(session.amount)}.`,
          "info_outline_rounded",
        );
      }
      void queryClient.invalidateQueries({ queryKey: qk.plans });
      // Web không có `extra`: chuyển session sang màn chờ qua store.
      PendingCheckoutStore.save(session, tokenStorage.accountId());
      router.push(Routes.proPayment);
    } catch (e) {
      if (e instanceof ApiError) {
        if (e.code === "billing_unavailable") toast.info(e.message, "schedule_rounded");
        else toast.error(e.friendlyMessage);
      } else {
        toast.error("Không tạo được giao dịch, vui lòng thử lại.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  const payButton = (
    <NeuButton onClick={pay} loading={submitting} tone="violet" height={54}>
      <Icon name="lock_rounded" size={18} />
      <span className="min-w-0 truncate font-baloo text-[16px] font-bold">Thanh toán {formatVnd(price.amount)}</span>
    </NeuButton>
  );

  const methodsView = (
    <div className="flex flex-col">
      <ProSectionTitle>Phương thức thanh toán</ProSectionTitle>
      {methods.map((m, i) => (
        <div key={m} className={i > 0 ? "mt-2.5" : undefined}>
          <MethodTile
            method={m}
            recommended={i === 0 && methods.length > 1}
            single={methods.length === 1}
            selected={m === method}
            onTap={() => setMethod(m)}
          />
        </div>
      ))}
      <div className="mt-4">
        <ProNote icon="event_available_rounded" text="Thanh toán 1 lần, KHÔNG tự gia hạn. Gần hết hạn Snaf sẽ nhắc bạn." />
      </div>
      <div className="mt-2">
        <ProNote
          icon="verified_user_outlined"
          text="Thanh toán được xác nhận tự động qua chuyển khoản ngân hàng. Snaf không lưu thông tin thẻ/tài khoản của bạn."
        />
      </div>
    </div>
  );

  const terms = (
    <p className="font-inter text-[11.5px] leading-[1.45]" style={{ color: ProColors.muted }}>
      Bằng việc thanh toán, bạn đồng ý với Điều khoản sử dụng và Chính sách hoàn tiền của Snaf.
    </p>
  );

  return (
    <DesktopFrame navIndex={-1}>
      <ProPage
        title="Thanh toán"
        bottomBar={(wide) =>
          wide ? null : <ProBottomBar caption="Tổng thanh toán" amount={formatVnd(price.amount)} button={payButton} />
        }
      >
        {(wide) => {
          const summary = <OrderSummary price={price} onChangeCycle={setCycle} />;
          if (wide) {
            return (
              <div style={{ padding: "12px 32px 40px" }}>
                <div className="mx-auto flex flex-col" style={{ maxWidth: 1000 }}>
                  <CheckoutSteps current={1} />
                  <div className="mt-6 flex items-start">
                    <div className="min-w-0 flex-1">{methodsView}</div>
                    <div style={{ width: 32 }} />
                    <div className="flex shrink-0 flex-col" style={{ width: 380 }}>
                      {summary}
                      <div className="mt-[18px]">{payButton}</div>
                      <div className="mt-3">{terms}</div>
                    </div>
                  </div>
                </div>
              </div>
            );
          }
          return (
            <div className="flex flex-col" style={{ padding: "4px 20px 24px" }}>
              <CheckoutSteps current={1} />
              <div className="mt-5">{summary}</div>
              <div className="mt-6">{methodsView}</div>
              <div className="mt-3">{terms}</div>
            </div>
          );
        }}
      </ProPage>
    </DesktopFrame>
  );
}

function OrderSummary({ price, onChangeCycle }: { price: PlanPrice; onChangeCycle: (c: BillingCycle) => void }) {
  const cycle = price.cycle;
  const yearly = cycle === "YEARLY";
  const b = BILLING[cycle];
  const fullPrice = BILLING.MONTHLY.price * b.months;
  const promoOff = price.originalAmount - price.amount;
  const label = "font-inter text-[13px]";
  const value = "font-inter text-[13px] font-semibold";
  return (
    <NeuCard radius={24} padding={18}>
      <div className="flex items-center">
        <ProIconTile size={44} />
        <div className="ml-3 min-w-0 flex-1">
          <div className="font-baloo text-[18px] font-bold" style={{ color: ProColors.ink }}>
            Snaf Pro
          </div>
          <div className="font-inter text-[12.5px]" style={{ color: ProColors.muted }}>
            {yearly ? `12 tháng · ${formatVnd(perMonthOf(price))}/tháng` : "1 tháng"}
          </div>
        </div>
      </div>
      {/* Đổi gói ngay tại đây, không phải quay lại bước 1. */}
      <div className="mt-3.5">
        <NeuSegmented<BillingCycle>
          label="Chu kỳ thanh toán"
          options={[
            ["MONTHLY", "Tháng"],
            ["YEARLY", "Năm"],
          ]}
          value={cycle}
          onChange={onChangeCycle}
          height={40}
          main
          thumbTone={NeuTones.violet}
          selectedStyle={{ fontFamily: "var(--font-baloo)", fontSize: 14, fontWeight: 700, color: Colors.violetInk }}
          unselectedStyle={{ fontFamily: "var(--font-baloo)", fontSize: 14, fontWeight: 600, color: Colors.hint }}
        />
      </div>
      <div className="mt-4 flex items-center">
        <span className={`${label} min-w-0 flex-1`} style={{ color: ProColors.muted }}>
          Giá gói
        </span>
        <span className={value} style={{ color: ProColors.ink }}>
          {formatVnd(fullPrice)}
        </span>
      </div>
      {yearly && (
        <div className="mt-2 flex items-center">
          <span className={`${label} min-w-0 flex-1`} style={{ color: ProColors.muted }}>
            Ưu đãi gói năm
          </span>
          <span className={value} style={{ color: Colors.successInk }}>
            -{formatVnd(fullPrice - b.price)}
          </span>
        </div>
      )}
      {promoOff > 0 && (
        <div className="mt-2 flex items-center">
          <span className={`${label} min-w-0 flex-1`} style={{ color: ProColors.muted }}>
            Ưu đãi lần nạp đầu (-{price.discountPercent}%)
          </span>
          <span className={value} style={{ color: Colors.successInk }}>
            -{formatVnd(promoOff)}
          </span>
        </div>
      )}
      <div className="my-3" style={{ height: 1, background: Colors.lavenderLine }} />
      <div className="flex items-center">
        <span className="min-w-0 flex-1 font-inter text-[14px] font-semibold" style={{ color: ProColors.ink }}>
          Tổng cộng
        </span>
        <span className="relative inline-flex" style={{ minWidth: 0 }} aria-live="polite">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={`${cycle}-${price.amount}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="font-baloo text-[24px] font-extrabold"
              style={{ color: ProColors.ink }}
            >
              {formatVnd(price.amount)}
            </motion.span>
          </AnimatePresence>
        </span>
      </div>
    </NeuCard>
  );
}

function MethodTile({
  method,
  recommended,
  single,
  selected,
  onTap,
}: {
  method: PaymentMethod;
  recommended: boolean;
  single: boolean;
  selected: boolean;
  onTap: () => void;
}) {
  const m = PAYMENT_METHOD[method];
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      aria-label={m.title}
      onClick={() => {
        navigator.vibrate?.(8);
        onTap();
      }}
      className="neu-btn flex w-full items-center text-left"
      style={{
        cursor: "pointer",
        padding: 14,
        background: selected ? ProColors.softBg : Colors.cardTint,
        borderRadius: 18,
        border: `${selected ? 2 : 1}px solid ${selected ? ProColors.violet : Colors.lavenderBorderAlt}`,
        transition: "background 180ms, border-color 180ms",
      }}
    >
      <PaymentMethodLogo method={method} />
      <span className="ml-3.5 min-w-0 flex-1">
        <span className="flex flex-wrap items-center" style={{ gap: "0 8px" }}>
          <span className="font-inter text-[14.5px] font-bold" style={{ color: ProColors.ink }}>
            {m.title}
          </span>
          {recommended && (
            <span className="font-inter text-[11px] font-bold" style={{ color: ProColors.violet }}>
              Khuyên dùng
            </span>
          )}
        </span>
        <span className="mt-0.5 block font-inter text-[12px] leading-[1.35]" style={{ color: ProColors.muted }}>
          {m.subtitle}
        </span>
      </span>
      <span className="ml-2 flex">
        <Icon
          name={single ? "check_circle_rounded" : selected ? "radio_button_checked_rounded" : "radio_button_off_rounded"}
          size={24}
          color={selected ? ProColors.violet : Colors.lavenderMid}
        />
      </span>
    </button>
  );
}
