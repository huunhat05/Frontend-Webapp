"use client";

// Widget dùng chung cho các màn Pro / thanh toán (port pro_widgets.dart).

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Icon, type IconName } from "@/components/icons/Icon";
import { NeuCard } from "@/components/neu";
import { NeuTones } from "@/lib/neu";
import { BILLING, perMonthOf, savePercent, type PaymentMethod, type PlanPrice } from "@/lib/api/models";
import { formatVnd } from "@/lib/format";
import { freeLocked, type ProFeatureRow } from "./proFeatures";
import { ProBadge, ProColors } from "./ProBadge";
import { ScreenAppBar } from "./ScreenAppBar";
import { useElementWidth } from "./useElementWidth";
import { Colors } from "@/lib/colors";

/** Bề rộng từ đó các màn Pro/thanh toán chia 2 cột (web PC). */
export const PRO_WIDE_BREAKPOINT = 880;

/**
 * Khung chung các màn Pro (ProScaffold): nền neu, AppBar phẳng, nội dung cuộn,
 * thanh CTA dính đáy. [children]/[bottomBar] nhận `wide` đo theo bề ngang vùng
 * nội dung (như LayoutBuilder), không phải bề ngang cửa sổ.
 */
export function ProPage({
  title,
  showBack = true,
  onBack,
  children,
  bottomBar,
}: {
  title: string;
  showBack?: boolean;
  onBack?: () => void;
  children: (wide: boolean) => React.ReactNode;
  bottomBar?: (wide: boolean) => React.ReactNode;
}) {
  const [ref, width] = useElementWidth<HTMLDivElement>();
  const wide = width >= PRO_WIDE_BREAKPOINT;
  const bar = width > 0 ? bottomBar?.(wide) : null;
  return (
    <div ref={ref} className="flex h-dvh flex-col" style={{ background: NeuTones.mainWhite.base }}>
      <ScreenAppBar
        title={title}
        background={NeuTones.mainWhite.base}
        showBack={showBack}
        onBack={onBack}
        titleSpacing={showBack ? 0 : 20}
        titleLineHeight={1.25}
        iconColor={ProColors.ink}
      />
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain" style={{ paddingBottom: bar ? 0 : "env(safe-area-inset-bottom)" }}>
        {width > 0 && children(wide)}
      </div>
      {bar}
    </div>
  );
}

/** Thanh CTA dính đáy (mobile): tổng tiền bên trái, nút bên phải. */
export function ProBottomBar({ caption, amount, button }: { caption: string; amount: string; button: React.ReactNode }) {
  return (
    <div
      className="flex shrink-0 items-center"
      style={{
        background: NeuTones.mainWhite.base,
        boxShadow: "0 -6px 20px rgba(107,90,142,0.122)",
        padding: "12px 20px calc(12px + env(safe-area-inset-bottom))",
      }}
    >
      <div className="flex flex-col">
        <span className="font-inter text-[12px]" style={{ color: ProColors.muted }}>
          {caption}
        </span>
        <span className="font-baloo text-[22px] font-extrabold leading-[1.1]" style={{ color: ProColors.ink }}>
          {amount}
        </span>
      </div>
      <div className="ml-4 min-w-0 flex-1">{button}</div>
    </div>
  );
}

function RadioDot({ selected }: { selected: boolean }) {
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-full"
      style={{
        width: 22,
        height: 22,
        background: selected ? ProColors.violet : Colors.white,
        border: `2px solid ${selected ? ProColors.violet : Colors.lavenderMid}`,
        transition: "background 200ms, border-color 200ms",
      }}
    >
      {selected && <Icon name="check_rounded" size={14} color={Colors.white} />}
    </span>
  );
}

/** Thẻ chọn gói tháng/năm (dạng radio). */
export function PlanOptionCard({ price, selected, onTap }: { price: PlanPrice; selected: boolean; onTap: () => void }) {
  const cycle = price.cycle;
  const yearly = cycle === "YEARLY";
  const b = BILLING[cycle];
  const discounted = price.discountPercent > 0 && price.amount < price.originalAmount;
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      aria-label={
        discounted
          ? `${b.label} ${formatVnd(price.amount)}, giảm ${price.discountPercent}% từ ${formatVnd(price.originalAmount)}`
          : `${b.label} ${formatVnd(price.amount)}`
      }
      onClick={() => {
        navigator.vibrate?.(8);
        onTap();
      }}
      className="neu-btn flex w-full items-center text-left"
      style={{
        cursor: "pointer",
        padding: "14px 16px",
        background: selected ? ProColors.softBg : Colors.cardTint,
        borderRadius: 20,
        border: `${selected ? 2 : 1}px solid ${selected ? ProColors.violet : Colors.lavenderBorderAlt}`,
        boxShadow: selected ? "0 6px 18px rgba(124,58,237,0.149)" : "none",
        transition: "background 200ms ease-out, border-color 200ms ease-out, box-shadow 200ms ease-out",
      }}
    >
      <RadioDot selected={selected} />
      <span className="ml-3 min-w-0 flex-1">
        <span className="flex flex-wrap items-center" style={{ gap: "4px 8px" }}>
          <span className="font-baloo text-[17px] font-bold" style={{ color: ProColors.ink }}>
            {b.label}
          </span>
          {yearly && (
            <span
              className="font-inter text-[11px] font-bold"
              style={{ padding: "2px 8px", background: Colors.successTint, borderRadius: 8, color: Colors.successInk }}
            >
              Tiết kiệm {savePercent(cycle)}%
            </span>
          )}
          {discounted && (
            <span
              className="font-inter text-[11px] font-bold"
              style={{ padding: "2px 8px", background: Colors.pink700, borderRadius: 8, color: Colors.white }}
            >
              -{price.discountPercent}% lần đầu
            </span>
          )}
        </span>
        <span className="mt-0.5 block font-inter text-[12.5px]" style={{ color: ProColors.muted }}>
          {yearly
            ? `Chỉ ${formatVnd(perMonthOf(price))}/tháng, trả 1 lần/năm`
            : discounted
              ? "Ưu đãi cho lần nạp đầu tiên"
              : "Linh hoạt, gia hạn từng tháng"}
        </span>
      </span>
      <span className="ml-2 flex flex-col items-end">
        {discounted && (
          <span className="font-inter text-[12px] line-through" style={{ color: ProColors.muted }}>
            {formatVnd(price.originalAmount)}
          </span>
        )}
        <span className="font-baloo text-[18px] font-extrabold" style={{ color: discounted ? ProColors.violet : ProColors.ink }}>
          {formatVnd(price.amount)}
        </span>
        <span className="font-inter text-[11px]" style={{ color: ProColors.muted }}>
          {b.periodLabel}
        </span>
      </span>
    </button>
  );
}

/** Bảng so sánh Free / Pro. */
export function ProComparisonTable({ rows }: { rows: ProFeatureRow[] }) {
  const head = "font-inter text-[12px] font-bold";
  return (
    <NeuCard radius={24} depth={5} padding="16px 16px 8px">
      <div className="flex items-center">
        <span className={head} style={{ flex: 10, color: ProColors.muted }}>
          Tính năng
        </span>
        <span className={`${head} text-center`} style={{ flex: 6, color: ProColors.muted }}>
          Free
        </span>
        <span className="flex justify-center" style={{ flex: 6 }}>
          <ProBadge fontSize={10} />
        </span>
      </div>
      <div className="mt-2">
        {rows.map((row, i) => (
          <div key={row.title} style={i > 0 ? { borderTop: `1px solid ${Colors.lavenderDivider}` } : undefined}>
            <ComparisonRow row={row} />
          </div>
        ))}
      </div>
    </NeuCard>
  );
}

function ComparisonRow({ row }: { row: ProFeatureRow }) {
  return (
    <div className="flex items-center font-inter text-[12.5px]" style={{ padding: "11px 0", color: ProColors.ink, lineHeight: 1.3 }}>
      <div className="flex min-w-0 items-center" style={{ flex: 10 }}>
        <Icon name={row.icon} size={18} color={ProColors.violet} />
        <span className="ml-2.5 min-w-0 flex-1">
          <span className="font-semibold">{row.title}</span>
          {row.soon && (
            <span className="text-[10.5px] font-bold" style={{ color: ProColors.amber, whiteSpace: "pre" }}>
              {"  Sắp có"}
            </span>
          )}
        </span>
      </div>
      <div className="flex justify-center text-center" style={{ flex: 6, color: ProColors.muted }}>
        {freeLocked(row) ? (
          <span role="img" aria-label="Không có trong gói Free" className="flex">
            <Icon name="lock_outline_rounded" size={16} color={Colors.lavenderIcon} />
          </span>
        ) : (
          row.free
        )}
      </div>
      <div className="flex justify-center text-center" style={{ flex: 6 }}>
        {row.pro === "Có" ? (
          <span role="img" aria-label="Có trong gói Pro" className="flex">
            <Icon name="check_circle_rounded" size={18} color={ProColors.violet} />
          </span>
        ) : (
          <span className="font-bold" style={{ color: ProColors.violet }}>
            {row.pro}
          </span>
        )}
      </div>
    </div>
  );
}

const STEP_LABELS = ["Chọn gói", "Thanh toán", "Hoàn tất"];

/** Thanh tiến trình 3 bước: Chọn gói → Thanh toán → Hoàn tất. */
export function CheckoutSteps({ current }: { current: number }) {
  // Flutter: Flexible(flex 5, loose) xen Expanded(flex 2) → tổng flex 19.
  return (
    <ol className="flex items-center" aria-label="Các bước thanh toán">
      {STEP_LABELS.map((label, i) => {
        const state = i < current ? 2 : i === current ? 1 : 0;
        return (
          <li key={label} className="contents" aria-current={state === 1 ? "step" : undefined}>
            {i > 0 && (
              <div className="shrink-0" style={{ width: `${(100 * 2) / 19}%` }} aria-hidden>
                <div style={{ height: 2, margin: "0 6px", background: i <= current ? ProColors.violet : "#E2DCEB" }} />
              </div>
            )}
            <div className="min-w-0" style={{ maxWidth: `${(100 * 5) / 19}%` }}>
              <Step index={i} label={label} state={state} />
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function Step({ index, label, state }: { index: number; label: string; state: number }) {
  const active = state > 0;
  return (
    <div className="flex items-center">
      <span
        className="flex shrink-0 items-center justify-center rounded-full font-inter text-[11px] font-bold"
        style={{ width: 22, height: 22, background: active ? ProColors.violet : Colors.lavenderLine, color: active ? Colors.white : ProColors.muted }}
      >
        {state === 2 ? <Icon name="check_rounded" size={14} color={Colors.white} /> : index + 1}
      </span>
      <span
        className="ml-1.5 min-w-0 truncate font-inter text-[12px]"
        style={{ fontWeight: state === 1 ? 700 : 500, color: active ? ProColors.ink : ProColors.muted }}
      >
        {label}
      </span>
    </div>
  );
}

/** Dòng ghi chú nhỏ có icon (bảo mật, gia hạn...). */
export function ProNote({ icon, text }: { icon: IconName; text: string }) {
  return (
    <div className="flex items-start">
      <Icon name={icon} size={15} color={ProColors.muted} />
      <p className="ml-2 min-w-0 flex-1 font-inter text-[12px] leading-[1.45]" style={{ color: ProColors.muted }}>
        {text}
      </p>
    </div>
  );
}

/** Tiêu đề mục nhỏ. */
export function ProSectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="pb-2.5 font-baloo text-[17px] font-bold" style={{ color: ProColors.ink }}>
      {children}
    </h2>
  );
}

/** Ô logo phương thức — màu nhận diện, chữ tự vẽ (không nhúng logo bản quyền). */
export function PaymentMethodLogo({ method, size = 44 }: { method: PaymentMethod; size?: number }) {
  const bg = method === "BANK_QR" ? "#EDE7FB" : method === "MOMO" ? "#A50064" : "#005BAA";
  return (
    <span
      className="flex shrink-0 items-center justify-center"
      style={{ width: size, height: size, background: bg, borderRadius: size * 0.3 }}
      aria-hidden
    >
      {method === "BANK_QR" ? (
        <Icon name="qr_code_2_rounded" size={size * 0.55} color={ProColors.violet} />
      ) : (
        <span className="font-inter font-extrabold text-white" style={{ fontSize: 13, padding: "0 3px" }}>
          {method === "MOMO" ? "MoMo" : "VNPAY"}
        </span>
      )}
    </span>
  );
}

/** Mục hỏi-đáp mở rộng (ExpansionTile): mũi tên xoay, nội dung trượt mở. */
export function ExpansionItem({ title, children }: { title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="neu-btn flex w-full items-center text-left"
        style={{ minHeight: 56, padding: "0 18px", cursor: "pointer" }}
      >
        <span className="min-w-0 flex-1 font-inter text-[14px] font-semibold" style={{ color: ProColors.ink }}>
          {title}
        </span>
        <motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.2 }} className="flex">
          <Icon name="keyboard_arrow_down_rounded" size={24} color={open ? ProColors.violet : ProColors.muted} />
        </motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            style={{ overflow: "hidden" }}
          >
            <div style={{ padding: "0 18px 14px" }}>{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
