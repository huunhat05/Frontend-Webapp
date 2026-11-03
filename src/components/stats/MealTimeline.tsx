"use client";

// Danh sách bữa ăn trong ngày: thẻ bữa, dòng món, nút thêm món.

import { useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { NeuCard, NeuSurface } from "@/components/neu";
import { MealScoreBadge, showMealScoreSheet } from "@/components/nutrition/MealScoreCard";
import type { MealEntry, MealItem, MealType } from "@/lib/api/models";
import { NeuDepth, NeuTones } from "@/lib/neu";
import { Colors } from "@/lib/colors";
import { fmtNum, fmtThousands } from "./statsUtil";
import { MealPhoto } from "./MealPhoto";

const MEAL_GRADIENT: Record<MealType, string> = {
  BREAKFAST: `linear-gradient(135deg, ${Colors.cyan300}, ${Colors.sky400})`,
  LUNCH: `linear-gradient(135deg, ${Colors.amber200}, ${Colors.amber400})`,
  DINNER: "linear-gradient(135deg, #FDA4AF, #F472B6)",
  SNACK: `linear-gradient(135deg, ${Colors.emerald300}, ${Colors.emerald400})`,
};

export interface MealActions {
  onAddItem: (meal: MealEntry) => void;
  onEditItem: (meal: MealEntry, item: MealItem) => void;
}

export function MealTimeline({ meals, columns = 1, ...actions }: { meals: MealEntry[]; columns?: 1 | 2 } & MealActions) {
  const column = (items: MealEntry[]) => (
    <div className="flex min-w-0 flex-1 flex-col" style={{ gap: 14 }}>
      {items.map((m) => (
        <MealCard key={m.type} meal={m} {...actions} />
      ))}
    </div>
  );
  if (columns === 2) {
    // Đọc theo hàng: sáng | trưa, tối | phụ.
    return (
      <div className="flex items-start" style={{ gap: 14 }}>
        {column(meals.filter((_, i) => i % 2 === 0))}
        {column(meals.filter((_, i) => i % 2 === 1))}
      </div>
    );
  }
  return (
    <div className="flex flex-col" style={{ gap: 10 }}>
      {meals.map((m) => (
        <MealCard key={m.type} meal={m} {...actions} />
      ))}
    </div>
  );
}

function MealCard({ meal, onAddItem, onEditItem }: { meal: MealEntry } & MealActions) {
  const dot = (
    <span className="block shrink-0 rounded-full" style={{ width: 10, height: 10, background: MEAL_GRADIENT[meal.type] }} aria-hidden />
  );
  const name = (
    <span className="min-w-0 flex-1 truncate font-inter" style={{ fontSize: 14, fontWeight: 700, color: Colors.inkSoft }}>
      {meal.name}
    </span>
  );
  const addButton = <AddItemButton onTap={() => onAddItem(meal)} label={`Thêm món vào ${meal.name.toLowerCase()}`} />;

  // Bữa chưa ghi: 1 dòng, không hiện "0 kcal 0g 0g 0g".
  if (!meal.isFilled) {
    return (
      <NeuCard radius={18} width="100%" padding="8px 8px 8px 14px">
        <div className="flex items-center">
          {dot}
          <span style={{ width: 10 }} />
          {name}
          <span style={{ width: 8 }} />
          {addButton}
        </div>
      </NeuCard>
    );
  }

  return (
    <NeuCard radius={22} width="100%" padding="14px 14px 10px 14px">
      {/* Hàng 1: tên bữa LUÔN đủ chỗ + điểm. */}
      <div className="flex items-center" style={{ gap: 8 }}>
        {dot}
        {name}
        {meal.score && (
          <MealScoreBadge
            score={meal.score}
            onTap={() => void showMealScoreSheet({ title: `Điểm ${meal.name.toLowerCase()}`, score: meal.score! })}
          />
        )}
      </div>
      <div style={{ height: 10 }} />
      {/* Hàng 2: ảnh + tổng calo, giờ ăn, đạm/bột/béo. */}
      <div className="flex items-center">
        {meal.imageUrl && <MealPhoto url={meal.imageUrl} />}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-end" style={{ columnGap: 8 }}>
            <span className="font-inter" style={{ fontSize: 18, fontWeight: 800, color: Colors.inkSoft }}>
              {fmtThousands(meal.calories)} kcal
            </span>
            {meal.time != null && (
              <span className="font-inter" style={{ fontSize: 12, color: Colors.hint, paddingBottom: 2 }}>
                lúc {fmtTime(meal.time)}
              </span>
            )}
          </div>
          <div style={{ height: 2 }} />
          <div className="font-inter" style={{ fontSize: 12, color: Colors.ink2 }}>
            Đạm {fmtNum(meal.proteinG)}g · Bột {fmtNum(meal.carbsG)}g · Béo {fmtNum(meal.fatG)}g
          </div>
        </div>
      </div>
      <div style={{ height: 12 }} />
      <div style={{ height: 1, background: "#E7E2F0" }} />
      <div style={{ height: 4 }} />
      {meal.items.map((item) => (
        <MealItemRow key={item.id} item={item} onTap={() => onEditItem(meal, item)} />
      ))}
      <div style={{ height: 4 }} />
      <div className="flex">{addButton}</div>
    </NeuCard>
  );
}

/** Backend trả `HH:mm:ss` — timeline chỉ hiện `HH:mm`. */
const fmtTime = (raw: string) => (raw.length > 5 ? raw.slice(0, 5) : raw);

// ─── Món ăn trong bữa — chạm để sửa/xoá ──────────────────────────────────────

function MealItemRow({ item, onTap }: { item: MealItem; onTap: () => void }) {
  const qtyLabel = item.quantity != null ? `${fmtNum(item.quantity)}${item.unit != null ? ` ${item.unit}` : ""}` : null;
  return (
    <button
      type="button"
      onClick={onTap}
      aria-label={`Sửa món ${item.name}`}
      className="neu-btn w-full text-left transition-colors hover:bg-black/[0.04]"
      style={{ display: "block", borderRadius: 12, cursor: "pointer" }}
    >
      <span className="flex items-center" style={{ padding: "8px 0" }}>
        <span className="min-w-0 flex-1">
          <span
            className="block font-inter"
            style={{
              fontSize: 13.5,
              fontWeight: 500,
              color: Colors.gray700,
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }}
          >
            {item.name}
          </span>
          {qtyLabel != null && (
            <span className="block font-inter" style={{ fontSize: 11.5, color: Colors.hint }}>
              {qtyLabel}
            </span>
          )}
        </span>
        <span style={{ width: 10 }} />
        <span className="font-inter" style={{ fontSize: 12.5, fontWeight: 600, color: Colors.ink2 }}>
          {item.calories.toFixed(0)} kcal
        </span>
        <span style={{ width: 2 }} />
        <Icon name="chevron_right_rounded" size={16} color={Colors.placeholder} />
      </span>
    </button>
  );
}

function AddItemButton({ onTap, label }: { onTap: () => void; label: string }) {
  const [down, setDown] = useState(false);
  // Vùng chạm cao 44px (padding vô hình), phần nhìn thấy giữ nguyên như Flutter.
  return (
    <button
      type="button"
      onClick={onTap}
      aria-label={label}
      onPointerDown={() => setDown(true)}
      onPointerUp={() => setDown(false)}
      onPointerLeave={() => setDown(false)}
      onPointerCancel={() => setDown(false)}
      className="neu-btn shrink-0"
      style={{ cursor: "pointer", padding: "7px 0", margin: "-7px 0" }}
    >
      <NeuSurface
        tone={NeuTones.dayChip}
        radius={14}
        depth={NeuDepth.s}
        flat
        inset={down}
        className="flex items-center"
        style={{ padding: "7px 12px", transition: "box-shadow 120ms ease" }}
      >
        <Icon name="add_rounded" size={15} color={Colors.violetInk} />
        <span style={{ width: 4 }} />
        <span className="font-inter" style={{ fontSize: 12, fontWeight: 700, color: Colors.violetInk }}>
          Thêm món
        </span>
      </NeuSurface>
    </button>
  );
}
