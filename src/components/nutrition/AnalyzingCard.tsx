// Thẻ tiến độ "AI đang phân tích" (bước ước theo thời gian).
import { useEffect, useState } from "react";
import { NeuButton, NeuCard } from "@/components/neu";
import { Icon } from "@/components/icons/Icon";
import { Ring } from "@/components/camera/Ring";
import { NeuDepth, NeuTones } from "@/lib/neu";
import { Colors } from "@/lib/colors";
import { GREEN_GRADIENT, PURPLE_GRADIENT } from "./mealReviewShared";

const ANALYZE_STEPS = [
  { at: 0, text: "Nhận diện món ăn trong ảnh" },
  { at: 3500, text: "Ước lượng khẩu phần" },
  { at: 7500, text: "Tính calo & chấm điểm bữa ăn" },
];

/** Các bước phân tích — ước theo thời gian (API không báo tiến độ thật). */
export function Analyzing({ onLeave }: { onLeave: () => void }) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const t0 = Date.now();
    const id = setInterval(() => setElapsed(Date.now() - t0), 250);
    return () => clearInterval(id);
  }, []);
  const current = ANALYZE_STEPS.reduce((c, step, i) => (elapsed >= step.at ? i : c), 0);
  return (
    <NeuCard tone={NeuTones.lavenderCard} radius={24} padding="18px 18px 16px">
      <div role="status" aria-live="polite">
        <p className="font-inter text-[15px] font-bold" style={{ color: Colors.inkSoft }}>
          AI đang phân tích món ăn…
        </p>
        <p className="font-inter text-[12.5px]" style={{ color: Colors.ink2, marginTop: 4 }}>
          Thường mất 5–15 giây.
        </p>
      </div>
      <ol style={{ marginTop: 14 }} className="flex flex-col" aria-hidden>
        {ANALYZE_STEPS.map((step, i) => {
          const done = i < current;
          const active = i === current;
          return (
            <li
              key={step.text}
              className="flex items-center"
              style={{
                gap: 12,
                padding: "7px 0",
                opacity: done || active ? 1 : 0.45,
              }}
            >
              <span
                className="flex shrink-0 items-center justify-center rounded-full"
                style={{
                  width: 26,
                  height: 26,
                  background: done ? GREEN_GRADIENT : active ? PURPLE_GRADIENT : "#E4DDF0",
                }}
              >
                {done ? (
                  <Icon name="check_rounded" size={16} color={Colors.white} />
                ) : active ? (
                  <Ring size={13} color={Colors.white} stroke={2} />
                ) : (
                  <span className="font-inter text-[11px] font-bold" style={{ color: Colors.lavenderMuted }}>
                    {i + 1}
                  </span>
                )}
              </span>
              <span
                className="font-inter text-[14px]"
                style={{
                  color: Colors.inkSoft,
                  fontWeight: active ? 700 : 500,
                }}
              >
                {step.text}
              </span>
            </li>
          );
        })}
      </ol>
      <div
        className="flex items-start"
        style={{
          gap: 10,
          marginTop: 12,
          padding: "10px 12px",
          borderRadius: 14,
          background: Colors.white,
        }}
      >
        <span className="flex shrink-0" style={{ marginTop: 1 }}>
          <Icon name="info_outline_rounded" size={17} color={Colors.secondary} />
        </span>
        <p className="font-inter text-[12.5px] leading-[1.45]" style={{ color: Colors.plumText }}>
          Bạn có thể rời màn này — AI vẫn chạy nền và báo khi xong.
        </p>
      </div>
      <div style={{ marginTop: 14 }}>
        <NeuButton tone="secondaryButton" height={46} depth={NeuDepth.m} onClick={onLeave}>
          <span className="font-baloo text-[15px] font-bold">Về trang chủ</span>
        </NeuButton>
      </div>
    </NeuCard>
  );
}
