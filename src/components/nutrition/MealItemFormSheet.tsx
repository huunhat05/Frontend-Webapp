"use client";

// Sheet thêm / sửa / xoá một món trong bữa — port meal_item_form_sheet.dart.
// Gọi: await showMealItemFormSheet({ meal, selectedDate, existingItem? }).
// Sau mỗi thao tác thành công, ngày đang chọn được làm mới rồi sheet mới đóng.

import { useRef, useState } from "react";
import { NeuButton, NeuTextField } from "@/components/neu";
import { showSheet } from "@/components/overlay/overlay";
import { toast } from "@/components/Toast";
import { refreshNutritionDay } from "@/components/stats/refresh";
import { fmtNum as fmtInt, parseDecimal } from "@/components/stats/statsUtil";
import { errorMessage } from "@/lib/api/client";
import { nutritionApi } from "@/lib/api/endpoints";
import type { MealEntry, MealItem, MealItemInput } from "@/lib/api/models";
import { formatApiDate, sameDay } from "@/lib/format";
import { useMealSave } from "@/lib/mealSave";
import { Colors } from "@/lib/colors";

export interface MealItemFormSheetOptions {
  meal: MealEntry;
  selectedDate: Date;
  /** Có = chế độ sửa/xoá món này; không = thêm món mới. */
  existingItem?: MealItem | null;
}

/** Mở bottom sheet thêm món (existingItem null) hoặc sửa/xoá món (có existingItem). */
export function showMealItemFormSheet({ meal, selectedDate, existingItem }: MealItemFormSheetOptions): Promise<void> {
  return showSheet<void>(
    (close) => <MealItemFormSheet meal={meal} selectedDate={selectedDate} existingItem={existingItem} onClose={() => close()} />,
    { bare: true, inShell: true },
  ).then(() => undefined);
}

// Dart: v == v.roundToDouble() ? toStringAsFixed(0) : v.toString()
const fmtNum = (v: number) => (v === Math.round(v) ? fmtInt(v) : String(v));


const FIELD_STYLE: React.CSSProperties = { fontSize: 14, color: Colors.inkSoft };

type FieldKey = "name" | "quantity" | "unit" | "calories" | "protein" | "fat" | "carbs";
type Errors = Partial<Record<FieldKey, string>>;

function macroValidator(v: string, max: number): string | null {
  const t = v.trim();
  if (!t) return "Bắt buộc";
  const n = parseDecimal(t);
  if (n === null) return "Không hợp lệ";
  if (n < 0 || n > max) return `0 – ${max.toFixed(0)}`;
  return null;
}

function validate(f: Record<FieldKey, string>): Errors {
  const e: Errors = {};
  const name = f.name.trim();
  if (!name) e.name = "Bắt buộc";
  else if ([...name].length > 150) e.name = "Tối đa 150 ký tự";

  const q = f.quantity.trim();
  if (q) {
    const n = parseDecimal(q);
    if (n === null) e.quantity = "Không hợp lệ";
    else if (n <= 0 || n > 10000) e.quantity = "0 < x ≤ 10000";
  }
  if ([...f.unit.trim()].length > 20) e.unit = "Tối đa 20 ký tự";

  const cal = macroValidator(f.calories, 5000);
  if (cal) e.calories = cal;
  const pro = macroValidator(f.protein, 1000);
  if (pro) e.protein = pro;
  const fat = macroValidator(f.fat, 1000);
  if (fat) e.fat = fat;
  const carbs = macroValidator(f.carbs, 1000);
  if (carbs) e.carbs = carbs;
  return e;
}

const FIELD_ORDER: FieldKey[] = ["name", "quantity", "unit", "calories", "protein", "fat", "carbs"];

export function MealItemFormSheet({
  meal,
  selectedDate,
  existingItem,
  onClose,
}: MealItemFormSheetOptions & { onClose: () => void }) {
  const isEdit = !!existingItem;
  const [values, setValues] = useState<Record<FieldKey, string>>(() => ({
    name: existingItem?.name ?? "",
    quantity: existingItem?.quantity != null ? fmtNum(existingItem.quantity) : "",
    unit: existingItem?.unit ?? "",
    calories: existingItem ? fmtNum(existingItem.calories) : "",
    protein: existingItem ? fmtNum(existingItem.proteinG) : "",
    fat: existingItem ? fmtNum(existingItem.fatG) : "",
    carbs: existingItem ? fmtNum(existingItem.carbsG) : "",
  }));
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  const mealSave = useMealSave();
  const [deleting, setDeleting] = useState(false);
  const refs = useRef<Partial<Record<FieldKey, HTMLInputElement | null>>>({});

  const set = (k: FieldKey) => (e: React.ChangeEvent<HTMLInputElement>) => setValues((v) => ({ ...v, [k]: e.target.value }));

  // Enter = sang ô kế tiếp (TextInputAction.next); ô cuối = xong (đóng bàn phím).
  const onEnter = (k: FieldKey) => (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
    e.preventDefault();
    const next = FIELD_ORDER[FIELD_ORDER.indexOf(k) + 1];
    if (next) refs.current[next]?.focus();
    else e.currentTarget.blur();
  };

  const field = (k: FieldKey, label: string, hint: string, numeric = false) => (
    <div className="min-w-0 flex-1">
      <Label>{label}</Label>
      <div style={{ height: 6 }} />
      <NeuTextField
        ref={(el) => {
          refs.current[k] = el;
        }}
        hint={hint}
        label={label}
        main
        value={values[k]}
        onChange={set(k)}
        onKeyDown={onEnter(k)}
        error={errors[k] ?? null}
        inputMode={numeric ? "decimal" : undefined}
        enterKeyHint={k === "carbs" ? "done" : "next"}
        autoComplete="off"
        style={FIELD_STYLE}
      />
    </div>
  );

  async function submit() {
    if (saving || deleting) return;
    const errs = validate(values);
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSaving(true);
    try {
      const quantityText = values.quantity.trim();
      const unitText = values.unit.trim();
      const input: MealItemInput = {
        name: values.name.trim(),
        quantity: quantityText ? (parseDecimal(quantityText) as number) : null,
        unit: unitText || null,
        calories: parseDecimal(values.calories) as number,
        proteinG: parseDecimal(values.protein) as number,
        fatG: parseDecimal(values.fat) as number,
        carbsG: parseDecimal(values.carbs) as number,
      };
      if (existingItem) {
        await nutritionApi.updateMealItem(meal.id as string, existingItem.id, input);
      } else {
        let eatenTime: string | undefined;
        const now = new Date();
        if (meal.time == null && sameDay(selectedDate, now)) {
          eatenTime = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
        }
        // eatenTime phải nằm trong payload: backend từ chối cùng key mà body khác.
        await mealSave({ date: formatApiDate(selectedDate), mealType: meal.type, eatenTime, input }, (idempotencyKey) =>
          nutritionApi.addMealItems({ date: selectedDate, mealType: meal.type, eatenTime, items: [input], idempotencyKey }),
        );
      }
      await refreshNutritionDay(selectedDate);
      onClose();
    } catch (e) {
      toast.error(errorMessage(e));
      setSaving(false);
    }
  }

  async function remove() {
    if (saving || deleting || !existingItem) return;
    setDeleting(true);
    try {
      await nutritionApi.deleteMealItem(meal.id as string, existingItem.id);
      await refreshNutritionDay(selectedDate);
      onClose();
    } catch (e) {
      toast.error(errorMessage(e));
      setDeleting(false);
    }
  }

  return (
    <div
      className="overflow-y-auto overscroll-contain"
      style={{
        background: Colors.white,
        borderRadius: "28px 28px 0 0",
        padding: "12px 20px calc(24px + var(--sheet-bottom-inset, env(safe-area-inset-bottom)))",
      }}
    >
      {/* Đặt màu gợi ý (hint) của Flutter: B8BEC8, cỡ 14. */}
      <style>{`.meal-item-form .neu-input::placeholder{color:${Colors.placeholder};font-size:14px}`}</style>
      <form
        className="meal-item-form"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <div className="flex justify-center" style={{ marginBottom: 16 }}>
          <span className="block" style={{ width: 40, height: 4, borderRadius: 2, background: Colors.border }} />
        </div>
        <h2 className="font-baloo" style={{ fontSize: 18, fontWeight: 700, color: Colors.inkSoft, lineHeight: 1.4 }}>
          {isEdit ? `Sửa món · ${meal.name}` : `Thêm món · ${meal.name}`}
        </h2>
        <div style={{ height: 16 }} />

        <Label>Tên món</Label>
        <div style={{ height: 6 }} />
        <NeuTextField
          ref={(el) => {
            refs.current.name = el;
          }}
          hint="Phở bò"
          label="Tên món"
          main
          value={values.name}
          onChange={set("name")}
          onKeyDown={onEnter("name")}
          error={errors.name ?? null}
          enterKeyHint="next"
          autoComplete="off"
          style={FIELD_STYLE}
        />
        <div style={{ height: 14 }} />

        <div className="flex items-start" style={{ gap: 12 }}>
          {field("quantity", "Số lượng", "1", true)}
          {field("unit", "Đơn vị", "tô, đĩa, ly...")}
        </div>
        <div style={{ height: 14 }} />

        <div className="flex items-start" style={{ gap: 12 }}>
          {field("calories", "Calo (kcal)", "450", true)}
          {field("protein", "Protein (g)", "25", true)}
        </div>
        <div style={{ height: 14 }} />

        <div className="flex items-start" style={{ gap: 12 }}>
          {field("fat", "Chất béo (g)", "12", true)}
          {field("carbs", "Tinh bột (g)", "60", true)}
        </div>
        <div style={{ height: 22 }} />

        <NeuButton onClick={() => void submit()} loading={saving} tone="violetPink" height={52}>
          <span className="font-baloo" style={{ fontSize: 16, fontWeight: 700 }}>
            {isEdit ? "Lưu thay đổi" : "Thêm món"}
          </span>
        </NeuButton>
        {isEdit && (
          <>
            <div style={{ height: 10 }} />
            <NeuButton onClick={() => void remove()} loading={deleting} tone="error" height={48}>
              <span className="font-baloo" style={{ fontSize: 16, fontWeight: 700 }}>
                Xoá món
              </span>
            </NeuButton>
          </>
        )}
      </form>
    </div>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return (
    <div className="font-inter" style={{ fontSize: 12, fontWeight: 600, color: Colors.inkSubtle }}>
      {children}
    </div>
  );
}
