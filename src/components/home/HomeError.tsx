"use client";

import { Icon } from "@/components/icons/Icon";
import { NeuButton } from "@/components/neu";
import { Colors } from "@/lib/colors";
import { HS } from "./homeStyles";

// Lỗi tải dữ liệu trang chủ.

export function HomeError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center" style={{ padding: "90px 24px 0" }}>
      <Icon name="cloud_off_rounded" size={40} color={Colors.hint} />
      <p className="text-center font-inter" style={{ ...HS.body, marginTop: 12 }}>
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
  );
}
