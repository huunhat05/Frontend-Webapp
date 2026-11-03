"use client";

// Thẻ hết lượt / lỗi / banner khoá lịch sử / spinner nạp thêm của AI Coach.

import { Icon } from "@/components/icons/Icon";
import { NeuButton } from "@/components/neu";
import { Spinner } from "@/components/neu/Spinner";
import { Colors } from "@/lib/colors";

/** Thay ô nhập khi đã hết lượt hỏi hôm nay. */
export function LimitCard({ isPro, onUpgrade }: { isPro: boolean; onUpgrade: () => void }) {
  return (
    <div style={{ padding: "6px 12px 12px" }}>
      <div
        className="flex items-center bg-white"
        style={{ padding: "14px 14px 14px 16px", borderRadius: 22, border: `1px solid ${Colors.lavenderBorder}` }}
      >
        <span
          className="flex shrink-0 items-center justify-center"
          style={{ width: 40, height: 40, borderRadius: 12, background: Colors.errorTint }}
        >
          <Icon name="hourglass_bottom_rounded" size={20} color={Colors.danger} />
        </span>
        <div className="min-w-0 flex-1" style={{ marginLeft: 12 }}>
          <p className="font-inter" style={{ fontSize: 14, fontWeight: 700, color: Colors.inkSoft }}>
            Đã hết lượt hỏi hôm nay
          </p>
          <p className="font-inter" style={{ marginTop: 2, fontSize: 12.5, color: Colors.ink2 }}>
            {isPro ? "Lượt hỏi sẽ được làm mới vào ngày mai." : "Nâng cấp Pro để hỏi thêm ngay."}
          </p>
        </div>
        {!isPro && (
          <div className="shrink-0" style={{ marginLeft: 10 }}>
            <NeuButton tone="violet" width={104} height={44} depth={4} paddingX={10} onClick={onUpgrade}>
              <span className="font-baloo" style={{ fontSize: 15, fontWeight: 700 }}>
                Nâng cấp
              </span>
            </NeuButton>
          </div>
        )}
      </div>
    </div>
  );
}

export function ErrorBody({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="flex flex-1 items-center justify-center" style={{ padding: 24 }}>
      <div className="flex flex-col items-center">
        <Icon name="cloud_off_rounded" size={40} color={Colors.hint} />
        <p className="text-center font-inter" style={{ marginTop: 12, fontSize: 14, color: Colors.ink2 }}>
          {message}
        </p>
        <div style={{ marginTop: 16 }}>
          <NeuButton tone="violetPink" width={160} height={46} onClick={onRetry}>
            <span className="font-baloo" style={{ fontSize: 16, fontWeight: 700 }}>
              Thử lại
            </span>
          </NeuButton>
        </div>
      </div>
    </div>
  );
}

/** Đầu lịch sử chat khi gói Free không xem được tin cũ hơn. */
export function HistoryLockedBanner({ onUpgrade }: { onUpgrade: () => void }) {
  return (
    <div className="flex justify-center" style={{ padding: "14px 0" }}>
      <button
        type="button"
        onClick={onUpgrade}
        className="flex items-center transition-colors hover:bg-[#E9DFFA]"
        style={{ minHeight: 44, padding: "10px 14px", borderRadius: 16, background: Colors.violetTint, cursor: "pointer", textAlign: "left" }}
      >
        <Icon name="lock_clock_rounded" size={16} color={Colors.clayBottom} />
        <span className="font-inter" style={{ marginLeft: 8, fontSize: 13, color: Colors.ink2 }}>
          Tin nhắn cũ hơn đã được ẩn.{" "}
          <span style={{ fontWeight: 700, color: Colors.clayBottom }}>Xem với Pro</span>
        </span>
      </button>
    </div>
  );
}

export function LoadMoreSpinner() {
  return (
    <div className="flex justify-center" style={{ padding: "16px 0" }}>
      <Spinner size={20} stroke={2} color={Colors.clayBottom} />
    </div>
  );
}
