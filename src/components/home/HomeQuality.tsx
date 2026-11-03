"use client";

// Thẻ "Chất lượng hôm nay": gộp điểm chấm (MealScore) của các bữa đã ghi thành một điểm cả ngày.
// Hạng luôn đi kèm chữ (A · Rất cân đối), không chỉ dựa vào màu.

import { Icon } from "@/components/icons/Icon";
import { NeuCard } from "@/components/neu";
import { NeuDepth, withAlpha } from "@/lib/neu";
import { FOCUS, HS } from "@/components/home/HomeParts";
import { GRADE_LABEL, type DayGrade, type DayQuality } from "@/components/home/homeLogic";
import { Colors } from "@/lib/colors";

// Bản đậm của màu hạng trong MealScoreCard — đủ tương phản 4.5:1 khi dùng làm chữ trên nền trắng.
const GRADE_COLOR: Record<DayGrade, string> = {
  A: Colors.green700,
  B: "#0F766E",
  C: Colors.yellow700,
  D: Colors.orange700,
  F: Colors.danger,
};

/** Thanh 0–100 chia vùng theo ngưỡng hạng (40/55/70/85) + vạch điểm hiện tại. */
function ScoreScale({ value, color }: { value: number; color: string }) {
  const zones: [number, number][] = [[0, 40], [40, 55], [55, 70], [70, 85], [85, 100]];
  return (
    <div aria-hidden className="relative" style={{ height: 14, marginTop: 14 }}>
      <div className="absolute flex w-full" style={{ top: 4, height: 6, gap: 2 }}>
        {zones.map(([a, b], i) => (
          <span key={a} style={{ flex: b - a, borderRadius: 999, background: value >= a ? withAlpha(color, 0.25 + i * 0.15) : Colors.lavenderRing }} />
        ))}
      </div>
      <span
        className="absolute"
        style={{ left: `${Math.min(100, Math.max(0, value))}%`, top: 0, width: 4, height: 14, marginLeft: -2, borderRadius: 2, background: color, boxShadow: `0 0 0 2px ${Colors.white}` }}
      />
    </div>
  );
}

export function QualityCard({ quality, onOpen }: { quality: DayQuality | null; onOpen: () => void }) {
  return (
    <NeuCard radius={24} depth={NeuDepth.m} padding="16px" style={{ minHeight: 190 }} role="region" aria-label="Chất lượng ăn uống hôm nay">
      <div className="flex items-center">
        <span aria-hidden className="flex shrink-0 items-center justify-center" style={{ width: 32, height: 32, borderRadius: 999, background: withAlpha(Colors.secondary, 0.1) }}>
          <Icon name="eco_rounded" size={18} color={Colors.secondary} />
        </span>
        <h2 className="flex-1 font-baloo" style={{ ...HS.cardTitle, marginLeft: 10 }}>
          Chất lượng hôm nay
        </h2>
      </div>

      {quality == null ? (
        <p className="font-inter" style={{ ...HS.body, color: Colors.inkSubtle, marginTop: 12 }}>
          Ghi bữa ăn để Snaf chấm điểm độ cân đối dinh dưỡng của bạn hôm nay.
        </p>
      ) : (
        <QualityBody quality={quality} onOpen={onOpen} />
      )}
    </NeuCard>
  );
}

function QualityBody({ quality, onOpen }: { quality: DayQuality; onOpen: () => void }) {
  const { value, grade, scoredMeals, tip, tipIsPositive } = quality;
  const color = GRADE_COLOR[grade];
  return (
    <>
      <div className="flex items-center" style={{ marginTop: 12, gap: 12 }}>
        <span
          aria-hidden
          className="flex shrink-0 items-center justify-center font-baloo"
          style={{ width: 52, height: 52, borderRadius: 16, background: withAlpha(color, 0.12), color, fontSize: 28, fontWeight: 800, lineHeight: 1 }}
        >
          {grade}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-inter" style={{ fontSize: 16, fontWeight: 700, color }}>
            {GRADE_LABEL[grade]}
          </p>
          <p className="font-inter" style={{ ...HS.small, color: Colors.inkSubtle }}>
            <span className="font-baloo" style={{ fontSize: 18, fontWeight: 700, color: Colors.inkSoft }}>
              {value}
            </span>
            /100 · từ {scoredMeals} bữa đã chấm
          </p>
        </div>
      </div>
      {/* Bản đọc cho trình đọc màn hình (khối hình phía trên ẩn). */}
      <p className="sr-only">
        Điểm chất lượng hôm nay {value} trên 100, hạng {grade}, {GRADE_LABEL[grade]}, tính từ {scoredMeals} bữa đã chấm.
      </p>
      <ScoreScale value={value} color={color} />

      {tip && (
        <div className="flex items-start" style={{ marginTop: 12, gap: 8 }}>
          <Icon name={tipIsPositive ? "star_rounded" : "lightbulb_rounded"} size={18} color={tipIsPositive ? Colors.amber700 : Colors.secondary} />
          <p className="min-w-0 flex-1 font-inter" style={{ ...HS.body, color: Colors.inkSoft }}>
            <span className="sr-only">{tipIsPositive ? "Điểm tốt: " : "Gợi ý: "}</span>
            {tip}
          </p>
        </div>
      )}

      <div className="flex justify-end" style={{ marginTop: 4 }}>
        <button
          type="button"
          onClick={onOpen}
          className={`flex items-center rounded-full transition-colors hover:bg-[rgba(124,58,237,0.06)] ${FOCUS}`}
          style={{ minHeight: 44, padding: "0 12px", marginRight: -8, color: Colors.secondary, cursor: "pointer" }}
        >
          <span className="font-inter" style={HS.link}>
            Xem từng bữa
          </span>
          <Icon name="chevron_right_rounded" size={18} color={Colors.secondary} />
        </button>
      </div>
    </>
  );
}
