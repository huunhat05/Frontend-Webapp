// Bottom sheet chỉnh sửa 1 món (cục bộ, không gọi API).
import { useState } from "react";
import { NeuButton, NeuTextField } from "@/components/neu";
import { SheetHandle } from "@/components/overlay/overlay";
import type { MealItemInput } from "@/lib/api/models";
import { Colors } from "@/lib/colors";
import { fmtNum, type EditableItem } from "./mealReviewShared";

function Label({ children }: { children: React.ReactNode }) {
  return (
    <span className="block font-inter text-[12px] font-semibold" style={{ color: Colors.inkSubtle }}>
      {children}
    </span>
  );
}

type FieldKey = "name" | "quantity" | "unit" | "calories" | "protein" | "fat" | "carbs";

function parseNum(t: string) {
  const s = t.trim().replace(",", ".");
  if (s === "" || isNaN(Number(s))) return NaN;
  return Number(s);
}

function macroError(v: string, max: number): string | null {
  const t = v.trim();
  if (!t) return "Bắt buộc";
  const n = parseNum(t);
  if (isNaN(n)) return "Không hợp lệ";
  if (n < 0 || n > max) return `0 – ${max.toFixed(0)}`;
  return null;
}

export function LocalMealItemSheet({
  existing,
  onSubmit,
}: {
  existing?: EditableItem;
  onSubmit: (v: MealItemInput) => void;
}) {
  const isEdit = !!existing;
  const [v, setV] = useState<Record<FieldKey, string>>({
    name: existing?.name ?? "",
    quantity: existing?.quantity != null ? fmtNum(existing.quantity) : "",
    unit: existing?.unit ?? "",
    calories: existing ? fmtNum(existing.calories) : "",
    protein: existing ? fmtNum(existing.proteinG) : "",
    fat: existing ? fmtNum(existing.fatG) : "",
    carbs: existing ? fmtNum(existing.carbsG) : "",
  });
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string | null>>>({});

  const set = (k: FieldKey) => (e: React.ChangeEvent<HTMLInputElement>) => setV((s) => ({ ...s, [k]: e.target.value }));

  const validate = (): Partial<Record<FieldKey, string | null>> => {
    const name = v.name.trim();
    const q = v.quantity.trim();
    let quantity: string | null = null;
    if (q) {
      const n = parseNum(q);
      if (isNaN(n)) quantity = "Không hợp lệ";
      else if (n <= 0 || n > 10000) quantity = "0 < x ≤ 10000";
    }
    return {
      name: !name ? "Bắt buộc" : name.length > 150 ? "Tối đa 150 ký tự" : null,
      quantity,
      unit: v.unit.trim().length > 20 ? "Tối đa 20 ký tự" : null,
      calories: macroError(v.calories, 5000),
      protein: macroError(v.protein, 1000),
      fat: macroError(v.fat, 1000),
      carbs: macroError(v.carbs, 1000),
    };
  };

  const submit = () => {
    const errs = validate();
    setErrors(errs);
    if (Object.values(errs).some(Boolean)) return;
    const quantityText = v.quantity.trim();
    const unitText = v.unit.trim();
    onSubmit({
      name: v.name.trim(),
      quantity: quantityText ? parseNum(quantityText) : null,
      unit: unitText || null,
      calories: parseNum(v.calories),
      proteinG: parseNum(v.protein),
      fatG: parseNum(v.fat),
      carbsG: parseNum(v.carbs),
    });
  };

  const textStyle = { fontSize: 14, color: Colors.inkSoft };
  const field = (k: FieldKey, label: string, hint: string, extra?: { decimal?: boolean }) => (
    <div className="min-w-0 flex-1">
      <Label>{label}</Label>
      <div style={{ height: 6 }} />
      <NeuTextField
        hint={hint}
        label={label}
        main
        value={v[k]}
        onChange={set(k)}
        error={errors[k]}
        inputMode={extra?.decimal ? "decimal" : undefined}
        enterKeyHint={k === "carbs" ? "done" : "next"}
        horizontalPadding={22}
        style={textStyle}
      />
    </div>
  );

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="snaf-item-form overflow-y-auto overscroll-contain"
      style={{
        background: Colors.white,
        borderRadius: "28px 28px 0 0",
        padding: "12px 20px calc(24px + env(safe-area-inset-bottom))",
      }}
    >
      <style>{`.snaf-item-form .neu-input::placeholder{color:${Colors.placeholder}}`}</style>
      <SheetHandle className="mb-4" />
      <h2 className="font-baloo text-[18px] font-bold" style={{ color: Colors.inkSoft }}>
        {isEdit ? "Sửa món" : "Thêm món"}
      </h2>
      <div style={{ height: 16 }} />
      <Label>Tên món</Label>
      <div style={{ height: 6 }} />
      <NeuTextField
        hint="Phở bò"
        label="Tên món"
        main
        value={v.name}
        onChange={set("name")}
        error={errors.name}
        enterKeyHint="next"
        style={textStyle}
      />
      <div style={{ height: 14 }} />
      <div className="flex items-start" style={{ gap: 12 }}>
        {field("quantity", "Số lượng", "1", { decimal: true })}
        {field("unit", "Đơn vị", "tô, đĩa, ly...")}
      </div>
      <div style={{ height: 14 }} />
      <div className="flex items-start" style={{ gap: 12 }}>
        {field("calories", "Calo (kcal)", "450", { decimal: true })}
        {field("protein", "Protein (g)", "25", { decimal: true })}
      </div>
      <div style={{ height: 14 }} />
      <div className="flex items-start" style={{ gap: 12 }}>
        {field("fat", "Chất béo (g)", "12", { decimal: true })}
        {field("carbs", "Tinh bột (g)", "60", { decimal: true })}
      </div>
      <div style={{ height: 22 }} />
      <NeuButton type="submit" tone="violetPink" height={52} onClick={() => {}}>
        <span className="font-baloo text-[16px] font-bold">{isEdit ? "Lưu thay đổi" : "Thêm món"}</span>
      </NeuButton>
    </form>
  );
}
