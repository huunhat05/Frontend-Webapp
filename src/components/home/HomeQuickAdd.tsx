"use client";

// Thẻ "Ghi nhanh": món hay ăn (GET /meals/frequent) — chạm 1 lần là thêm vào bữa đang chọn,
// không cần chụp ảnh, không tốn lượt AI. Khẩu phần lấy theo lần ghi gần nhất của món.

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Icon } from "@/components/icons/Icon";
import { NeuCard } from "@/components/neu";
import { Spinner } from "@/components/neu/Spinner";
import { toast } from "@/components/Toast";
import { errorMessage } from "@/lib/api/client";
import { nutritionApi } from "@/lib/api/endpoints";
import type { FrequentFood, HomeSummary, MealType } from "@/lib/api/models";
import { formatApiDate, formatInt } from "@/lib/format";
import { useMealSave } from "@/lib/mealSave";
import { NeuDepth } from "@/lib/neu";
import { invalidateNutrition, qk, queryClient, useFrequentFoods } from "@/lib/query";
import { FOCUS, HS } from "@/components/home/HomeParts";
import { Skel } from "@/components/home/HomeSkeleton";
import { nextMeal } from "@/components/home/homeLogic";
import { Colors, Alpha } from "@/lib/colors";

type Today = HomeSummary["today"];

const MEALS: { type: MealType; short: string; label: string }[] = [
  { type: "BREAKFAST", short: "Sáng", label: "bữa sáng" },
  { type: "LUNCH", short: "Trưa", label: "bữa trưa" },
  { type: "DINNER", short: "Tối", label: "bữa tối" },
  { type: "SNACK", short: "Phụ", label: "bữa phụ" },
];
const labelOf = (t: MealType) => MEALS.find((m) => m.type === t)!.label;

/** "1 tô · 450 kcal" — bỏ phần khẩu phần khi thiếu. */
function portionText(f: FrequentFood): string {
  const q = f.quantity != null && f.unit ? `${formatInt(f.quantity)} ${f.unit} · ` : "";
  return `${q}${formatInt(f.calories)} kcal`;
}

/** Chọn bữa sẽ thêm vào (mặc định bữa tiếp theo). Mỗi nút cao 44px, cách nhau 8px. */
function MealPicker({ value, onChange }: { value: MealType; onChange: (t: MealType) => void }) {
  return (
    <div role="radiogroup" aria-label="Thêm vào bữa" className="grid" style={{ gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 8 }}>
      {MEALS.map((m) => {
        const on = m.type === value;
        return (
          <button
            key={m.type}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={`Thêm vào ${m.label}`}
            onClick={() => onChange(m.type)}
            className={`font-inter transition-colors ${FOCUS}`}
            style={{
              height: 44,
              borderRadius: 14,
              fontSize: 14,
              fontWeight: on ? 700 : 600,
              color: on ? Colors.white : Colors.inkSubtle,
              background: on ? Colors.secondary : Colors.white,
              boxShadow: on ? "0 2px 6px rgba(124,58,237,0.25)" : "inset 0 0 0 1.5px #E5E1EE",
              cursor: "pointer",
              touchAction: "manipulation",
            }}
          >
            {m.short}
          </button>
        );
      })}
    </div>
  );
}

function FoodTile({ food, pending, disabled, onAdd, mealLabel }: { food: FrequentFood; pending: boolean; disabled: boolean; onAdd: () => void; mealLabel: string }) {
  return (
    <button
      type="button"
      onClick={onAdd}
      disabled={disabled}
      aria-label={`Thêm ${food.name}, ${portionText(food)}, vào ${mealLabel}`}
      aria-busy={pending}
      className={`flex min-w-0 items-center bg-white text-left transition-colors hover:bg-[#FAF8FF] active:bg-[#F3EEFF] ${FOCUS}`}
      style={{
        minHeight: 60,
        padding: "10px 8px 10px 12px",
        gap: 8,
        borderRadius: 18,
        boxShadow: `0 1px 2px rgba(31,41,55,0.06), 0 4px 12px ${Alpha.violet06}, inset 0 0 0 1px ${Colors.lavenderRing}`,
        cursor: disabled ? "default" : "pointer",
        opacity: disabled && !pending ? 0.6 : 1,
        touchAction: "manipulation",
      }}
    >
      <span className="min-w-0 flex-1">
        <span className="block truncate font-inter" style={{ fontSize: 14.5, fontWeight: 600, color: Colors.inkSoft, lineHeight: 1.3 }}>
          {food.name}
        </span>
        <span className="block truncate font-inter" style={{ fontSize: 12.5, color: Colors.inkSubtle, lineHeight: 1.4, marginTop: 2 }}>
          {portionText(food)}
        </span>
      </span>
      <span
        aria-hidden
        className="flex shrink-0 items-center justify-center"
        style={{ width: 36, height: 36, borderRadius: 12, background: Alpha.violet10 }}
      >
        {pending ? <Spinner size={18} color={Colors.secondary} /> : <Icon name="add_rounded" size={22} color={Colors.secondary} />}
      </span>
    </button>
  );
}

export function QuickAddCard({ today, date }: { today: Today; date: Date }) {
  const frequent = useFrequentFoods();
  const [meal, setMeal] = useState<MealType>(() => nextMeal(today.loggedMealTypes, new Date().getHours()) ?? "SNACK");
  const [pendingName, setPendingName] = useState<string | null>(null);

  const mealSave = useMealSave();

  const add = useMutation({
    mutationFn: (food: FrequentFood) => {
      const input = {
        date,
        mealType: meal,
        source: "QUICK_ADD",
        items: [{ name: food.name, quantity: food.quantity, unit: food.unit, calories: food.calories, proteinG: food.proteinG, carbsG: food.carbsG, fatG: food.fatG }],
      };
      return mealSave({ ...input, date: formatApiDate(date) }, (idempotencyKey) =>
        nutritionApi.addMealItems({ ...input, idempotencyKey }),
      );
    },
    onMutate: (food) => setPendingName(food.name),
    onSuccess: (_r, food) => {
      toast.success(`Đã thêm ${food.name} vào ${labelOf(meal)}`);
      invalidateNutrition(date);
      void queryClient.invalidateQueries({ queryKey: qk.frequent });
    },
    onError: (e) => toast.error(errorMessage(e)),
    onSettled: () => setPendingName(null),
  });

  // Backend cũ chưa có endpoint → ẩn hẳn thẻ thay vì hiện lỗi.
  if (frequent.isError) return null;
  const foods = frequent.data ?? [];

  return (
    <NeuCard radius={28} depth={NeuDepth.m} padding="20px" role="region" aria-label="Ghi nhanh món quen">
      <div className="flex items-center">
        <span aria-hidden className="flex shrink-0 items-center justify-center" style={{ width: 32, height: 32, borderRadius: 999, background: Alpha.violet10 }}>
          <Icon name="bolt_rounded" size={20} color={Colors.secondary} />
        </span>
        <h2 className="flex-1 font-baloo" style={{ ...HS.cardTitle, marginLeft: 10 }}>
          Ghi nhanh món quen
        </h2>
      </div>
      <p className="font-inter" style={{ ...HS.small, color: Colors.inkSubtle, marginTop: 4 }}>
        Chạm 1 lần để thêm, không tốn lượt chụp AI.
      </p>

      <div style={{ marginTop: 14 }}>
        <MealPicker value={meal} onChange={setMeal} />
      </div>

      <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(136px, 1fr))", gap: 8, marginTop: 12 }}>
        {frequent.isPending
          ? [0, 1, 2, 3].map((i) => <Skel key={i} h={60} r={18} />)
          : foods.map((f) => (
              <FoodTile
                key={f.name}
                food={f}
                mealLabel={labelOf(meal)}
                pending={pendingName === f.name}
                // Một món một lúc: tránh chạm đúp thêm trùng.
                disabled={add.isPending}
                onAdd={() => add.mutate(f)}
              />
            ))}
      </div>

      {!frequent.isPending && foods.length === 0 && (
        <p className="font-inter" style={{ ...HS.body, color: Colors.inkSubtle, marginTop: 4 }}>
          Món bạn ghi từ 2 lần trở lên sẽ hiện ở đây để thêm nhanh.
        </p>
      )}
    </NeuCard>
  );
}
