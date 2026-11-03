"use client";

// Thẻ hành động chính ngay dưới hero: "bữa tiếp theo" (kèm gợi ý calo) + dòng thời gian 4 bữa hôm nay
// + nút "Chụp bữa ăn" / "Gợi ý món". Dòng thời gian và "bữa tiếp theo" nằm chung một thẻ để trang không nói một việc hai lần.

import { useMemo, useState } from "react";
import { Icon, type IconName } from "@/components/icons/Icon";
import { formatInt } from "@/lib/format";
import { NeuCard } from "@/components/neu";
import { NeuTones, withAlpha } from "@/lib/neu";
import type { HomeSummary, MealEntry, MealType } from "@/lib/api/models";
import { useNutritionDay } from "@/lib/query";
import { FOCUS, HS } from "@/components/home/HomeParts";
import { mealGuidance, nextMeal } from "@/components/home/homeLogic";
import { Colors, Alpha } from "@/lib/colors";

type Today = HomeSummary["today"];

const MEAL_LABEL: Record<MealType, string> = {
  BREAKFAST: "Bữa sáng",
  LUNCH: "Bữa trưa",
  DINNER: "Bữa tối",
  SNACK: "Bữa phụ",
};
const MEAL_SHORT: Record<MealType, string> = { BREAKFAST: "Sáng", LUNCH: "Trưa", DINNER: "Tối", SNACK: "Phụ" };
const SLOT_ORDER: MealType[] = ["BREAKFAST", "LUNCH", "DINNER", "SNACK"];

// Màu theo bữa chỉ dùng cho chip icon (nền nhạt) — nút chính luôn là gradient tím–hồng của thương hiệu.
const MEAL_COLORS: Record<MealType, string> = {
  BREAKFAST: "#0284C7",
  LUNCH: Colors.amber600,
  DINNER: "#9333EA",
  SNACK: Colors.emerald600,
};
const MEAL_ICONS: Record<MealType, IconName> = {
  BREAKFAST: "wb_twilight_rounded",
  LUNCH: "wb_sunny_rounded",
  DINNER: "nightlight_round",
  SNACK: "cookie_rounded",
};

/** Kích thước ô ảnh cố định (không CLS khi ảnh tải xong). */
const THUMB_H = 56;

interface SlotData {
  type: MealType;
  logged: boolean;
  kcal: number | null;
  imageUrl: string | null;
}

/** Gộp: loggedMealTypes (có ngay từ /home) + chi tiết từng bữa từ /nutrition (ảnh, kcal) khi đã tải. */
function buildSlots(today: Today, meals: MealEntry[] | undefined): SlotData[] {
  return SLOT_ORDER.map((type) => {
    const entries = (meals ?? []).filter((m) => m.type === type && m.isFilled);
    const kcal = entries.length ? entries.reduce((s, m) => s + m.calories, 0) : null;
    return {
      type,
      logged: today.loggedMealTypes.includes(type) || entries.length > 0,
      kcal,
      imageUrl: entries.find((m) => m.imageUrl)?.imageUrl ?? null,
    };
  });
}

function MealSlot({ slot, isNext, onOpenStats, onAdd }: { slot: SlotData; isNext: boolean; onOpenStats: () => void; onAdd: () => void }) {
  const { type, logged, kcal, imageUrl } = slot;
  const [imgFailed, setImgFailed] = useState(false);
  const color = MEAL_COLORS[type];
  const name = MEAL_LABEL[type];
  const caption = logged ? (kcal != null ? `${formatInt(kcal)} kcal` : "Đã ghi") : "Thêm";

  return (
    <button
      type="button"
      onClick={logged ? onOpenStats : onAdd}
      aria-label={
        logged
          ? `${name}: đã ghi${kcal != null ? `, ${formatInt(kcal)} kcal` : ""}. Xem trong thống kê`
          : `${name}: chưa ghi. Chụp ${name.toLowerCase()}`
      }
      className={`flex min-w-0 flex-col items-center rounded-2xl ${FOCUS}`}
      style={{ gap: 4, cursor: "pointer", padding: 0, background: "none" }}
    >
      <span className="font-inter" style={{ fontSize: 12, fontWeight: isNext ? 700 : 600, color: isNext ? Colors.secondary : Colors.inkSubtle, lineHeight: 1.2 }}>
        {MEAL_SHORT[type]}
      </span>
      <span
        className="relative flex w-full items-center justify-center overflow-hidden"
        style={{
          height: THUMB_H,
          borderRadius: 16,
          background: logged ? withAlpha(color, 0.12) : Colors.white,
          border: logged ? "none" : `1.5px dashed ${isNext ? Colors.secondary : "rgba(124,58,237,0.4)"}`,
          boxShadow: isNext && !logged ? `0 0 0 3px ${Alpha.violet14}` : "none",
        }}
      >
        {logged ? (
          imageUrl && !imgFailed ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={imageUrl}
              alt=""
              loading="lazy"
              decoding="async"
              width={76}
              height={THUMB_H}
              onError={() => setImgFailed(true)}
              style={{ width: "100%", height: THUMB_H, objectFit: "cover", display: "block" }}
            />
          ) : (
            <Icon name={MEAL_ICONS[type]} size={26} color={color} />
          )
        ) : (
          <Icon name="add_rounded" size={26} color={Colors.secondary} />
        )}
      </span>
      <span className="font-inter" style={{ fontSize: 12, fontWeight: logged ? 600 : 500, color: logged ? Colors.inkSoft : Colors.inkSubtle, lineHeight: 1.2, whiteSpace: "nowrap" }}>
        {caption}
      </span>
    </button>
  );
}

export function ActionsArea({
  today,
  onCamera,
  onSuggest,
  onOpenStats,
}: {
  today: Today;
  onCamera: () => void;
  onSuggest: () => void;
  onOpenStats: () => void;
}) {
  const meal = nextMeal(today.loggedMealTypes, new Date().getHours());
  const color = meal == null ? Colors.emerald600 : MEAL_COLORS[meal];
  const title = meal == null ? "Đã ghi đủ 3 bữa chính" : MEAL_LABEL[meal];
  const subtitle = mealGuidance(today, meal);

  const todayDate = useMemo(() => new Date(), []);
  const day = useNutritionDay(todayDate);
  const slots = buildSlots(today, day.data?.meals);

  return (
    <NeuCard
      tone={NeuTones.mainWhite}
      padding="20px"
      // Card phẳng (viền mảnh) để hero phía trên vẫn là điểm nhấn; thẻ là một landmark có tên.
      role="region"
      aria-label={meal == null ? "Hôm nay" : `Bữa tiếp theo: ${title}`}
    >
      <div className="flex items-start" style={{ gap: 12 }}>
        <span
          aria-hidden
          className="flex shrink-0 items-center justify-center"
          style={{ width: 48, height: 48, borderRadius: 999, background: withAlpha(color, 0.14) }}
        >
          <Icon name={meal == null ? "check_rounded" : MEAL_ICONS[meal]} size={24} color={color} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-inter" style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: 0.3, color: Colors.inkSubtle }}>
            {meal == null ? "HÔM NAY" : "BỮA TIẾP THEO"}
          </p>
          <p className="truncate font-baloo" style={{ ...HS.cardTitle, fontSize: 18 }}>
            {title}
          </p>
          <p className="font-inter" style={{ ...HS.body, color: Colors.inkSubtle, marginTop: 2 }}>
            {subtitle}
          </p>
        </div>
      </div>

      {/* Dòng thời gian bữa ăn hôm nay: đã ghi → ảnh + kcal (mở Thống kê); chưa ghi → ô "+" mở camera. */}
      <div role="group" aria-label="Các bữa ăn hôm nay" className="grid" style={{ gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 8, marginTop: 16 }}>
        {slots.map((s) => (
          <MealSlot key={s.type} slot={s} isNext={s.type === meal} onOpenStats={onOpenStats} onAdd={onCamera} />
        ))}
      </div>

      <div className="flex" style={{ marginTop: 16, gap: 12 }}>
        <button
          type="button"
          onClick={onCamera}
          aria-label={meal == null ? "Chụp bữa ăn" : `Chụp bữa ăn — ${title}`}
          className={`flex min-w-0 items-center justify-center transition-[filter,transform] hover:brightness-105 active:scale-[0.98] active:brightness-95 motion-reduce:transition-none motion-reduce:active:scale-100 ${FOCUS}`}
          style={{
            flex: 2,
            height: 56,
            borderRadius: 20,
            background: `linear-gradient(to bottom right, ${Colors.secondary}, ${Colors.pink600})`,
            boxShadow: "0 8px 20px rgba(124,58,237,0.30)",
            color: Colors.white,
            cursor: "pointer",
          }}
        >
          <Icon name="photo_camera_rounded" size={24} color={Colors.white} />
          <span className="truncate font-baloo" style={{ fontSize: 17, fontWeight: 700, marginLeft: 8 }}>
            Chụp bữa ăn
          </span>
        </button>
        <button
          type="button"
          onClick={onSuggest}
          aria-label="Gợi ý món"
          className={`flex min-w-0 items-center justify-center bg-white transition-colors hover:bg-[#F5F3FF] active:bg-[#EDE9FE] ${FOCUS}`}
          style={{
            flex: 1,
            height: 56,
            borderRadius: 20,
            boxShadow: "inset 0 0 0 1.5px rgba(124,58,237,0.35)",
            cursor: "pointer",
          }}
        >
          <Icon name="auto_awesome_rounded" size={20} color={Colors.secondary} />
          <span className="truncate font-baloo" style={{ fontSize: 15, fontWeight: 700, color: Colors.inkSoft, marginLeft: 6 }}>
            Gợi ý món
          </span>
        </button>
      </div>
    </NeuCard>
  );
}
