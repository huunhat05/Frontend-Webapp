"use client";

// Cột thông tin chuyển khoản / hướng dẫn và thẻ kết thúc của màn thanh toán.

import { Icon } from "@/components/icons/Icon";
import { NeuButton, NeuCard, NeuSurface } from "@/components/neu";
import { TextButton } from "@/components/overlay/NeuDialogShell";
import { ProColors } from "@/components/pro/ProBadge";
import { ProNote, ProSectionTitle } from "@/components/pro/ProWidgets";
import { PAYMENT_METHOD, type CheckoutSession, type CheckoutStatus } from "@/lib/api/models";
import { formatVnd } from "@/lib/format";
import { NeuDepth, NeuTones } from "@/lib/neu";
import { Colors } from "@/lib/colors";

export function SidePanel({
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
    <div className="flex items-center" style={{ padding: "10px 0", borderBottom: last ? undefined : `1px solid ${Colors.lavenderDivider}` }}>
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

export function EndedCard({ status, onRetry }: { status: CheckoutStatus; onRetry: () => void }) {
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
          <Icon name={expired ? "timer_off_rounded" : "cancel_outlined"} size={30} color={Colors.warningInk} />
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
