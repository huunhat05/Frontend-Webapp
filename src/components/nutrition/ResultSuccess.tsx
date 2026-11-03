// Khối kết quả thành công: loại bữa, ngày, macro, điểm, danh sách món, nút lưu.
import type { RefObject } from "react";
import { NeuButton, NeuCard, NeuChip, NeuIconButton } from "@/components/neu";
import { Icon } from "@/components/icons/Icon";
import { MEAL_NAME, MEAL_TYPES, type MealFlag, type MealScore, type MealType } from "@/lib/api/models";
import { parseApiDate, formatApiDate } from "@/lib/format";
import { NeuDepth, NeuTones } from "@/lib/neu";
import { Colors } from "@/lib/colors";
import { MealFlagsRow, MealScoreCard } from "./MealScoreCard";
import {
  GREEN_GRADIENT,
  PURPLE_GRADIENT,
  YELLOW_GRADIENT,
  fmtNum,
  formatDmy,
  type EditableItem,
} from "./mealReviewShared";

interface Props {
  description: string | null;
  mealType: MealType;
  changeMealType: (t: MealType) => void;
  score: MealScore | null;
  scoring: boolean;
  comment: string | null;
  flags: MealFlag[];
  date: Date;
  setDate: (d: Date) => void;
  dateInput: RefObject<HTMLInputElement | null>;
  pickDate: () => void;
  minDate: string;
  maxDate: string;
  items: EditableItem[];
  openItemSheet: (existing?: EditableItem) => void;
  removeItem: (item: EditableItem) => void;
  totalCalories: number;
  totalProtein: number;
  totalFat: number;
  totalCarbs: number;
  saving: boolean;
  save: () => void;
}

export function ResultSuccess({
  description,
  mealType,
  changeMealType,
  score,
  scoring,
  comment,
  flags,
  date,
  setDate,
  dateInput,
  pickDate,
  minDate,
  maxDate,
  items,
  openItemSheet,
  removeItem,
  totalCalories,
  totalProtein,
  totalFat,
  totalCarbs,
  saving,
  save,
}: Props) {
  return (
    <div>
      {description && (
        <>
          <p className="font-inter text-[15px] font-semibold" style={{ color: Colors.inkSoft }}>
            {description}
          </p>
          <div style={{ height: 16 }} />
        </>
      )}

      {/* Bữa + ngày */}
      <div className="flex" style={{ gap: 8 }} role="group" aria-label="Loại bữa">
        {MEAL_TYPES.map((type) => (
          <NeuChip key={type} selected={type === mealType} onClick={() => changeMealType(type)}>
            <span className="font-baloo text-[12px] font-bold" style={{ color: Colors.ink, lineHeight: 1.1 }}>
              {MEAL_NAME[type]}
            </span>
          </NeuChip>
        ))}
      </div>
      {score?.mealBudgetCalories != null && (
        <p className="font-inter text-[12px]" style={{ color: Colors.ink2, marginTop: 6 }}>
          Đang chấm theo {MEAL_NAME[mealType]} · mức gợi ý ~{score.mealBudgetCalories} kcal
        </p>
      )}
      <div style={{ height: 12 }} />
      <div className="relative inline-block">
        <button
          type="button"
          onClick={pickDate}
          aria-label={`Chọn ngày ăn, ${formatDmy(date)}`}
          className="-my-3 flex cursor-pointer items-center py-3"
        >
          <Icon name="calendar_today_rounded" size={16} color={Colors.ink2} />
          <span className="ml-2 font-inter text-[14px] font-medium" style={{ color: Colors.inkSoft }}>
            {formatDmy(date)}
          </span>
          <span className="ml-1.5 flex">
            <Icon name="keyboard_arrow_down_rounded" size={18} color={Colors.ink2} />
          </span>
        </button>
        <input
          ref={dateInput}
          type="date"
          tabIndex={-1}
          aria-hidden
          min={minDate}
          max={maxDate}
          value={formatApiDate(date)}
          onChange={(e) => e.target.value && setDate(parseApiDate(e.target.value))}
          className="pointer-events-none absolute bottom-0 left-0 h-0 w-0 opacity-0"
        />
      </div>
      <div style={{ height: 20 }} />

      {/* Card tổng calo & dinh dưỡng */}
      <NeuCard raised tone={NeuTones.lavenderCard} padding={20}>
        <h2 className="font-inter text-[16px] font-bold" style={{ color: Colors.inkSoft }}>
          Calo &amp; dinh dưỡng
        </h2>
        <div className="flex" style={{ gap: 16, marginTop: 16 }}>
          <div style={{ flex: 4 }} className="min-w-0">
            <NeuCard radius={20} depth={NeuDepth.m} padding="16px 12px">
              <div className="flex flex-col items-center">
                <div
                  className="flex items-center justify-center rounded-full"
                  style={{ width: 52, height: 52, background: PURPLE_GRADIENT }}
                >
                  <Icon name="bolt" size={26} color={Colors.white} />
                </div>
                <p className="text-center" style={{ marginTop: 10 }}>
                  <span className="font-inter text-[26px] font-extrabold" style={{ color: Colors.inkSoft }}>
                    {totalCalories.toFixed(0)}
                  </span>
                  <span className="font-inter text-[12px]" style={{ color: Colors.ink2 }}>
                    {" "}
                    kcal
                  </span>
                </p>
                <p className="font-inter text-[12px]" style={{ color: Colors.ink2, marginTop: 4 }}>
                  Calo
                </p>
              </div>
            </NeuCard>
          </div>
          <div style={{ flex: 5 }} className="min-w-0">
            <MacroRow
              label="Chất béo"
              value={`${totalFat.toFixed(0)}g`}
              gradient={YELLOW_GRADIENT}
              icon="water_drop_rounded"
            />
            <MacroRow
              label="Tinh bột"
              value={`${totalCarbs.toFixed(0)}g`}
              gradient={GREEN_GRADIENT}
              icon="grain_rounded"
            />
            <MacroRow
              label="Protein"
              value={`${totalProtein.toFixed(0)}g`}
              gradient={YELLOW_GRADIENT}
              icon="fitness_center_rounded"
            />
          </div>
        </div>
      </NeuCard>
      <div style={{ height: 20 }} />

      {/* Chip đặc điểm bữa ăn (flags AI) */}
      {flags.length > 0 && (
        <>
          <MealFlagsRow flags={flags} />
          <div style={{ height: 16 }} />
        </>
      )}

      {/* Card chấm điểm — ẩn nếu chưa có điểm */}
      {score && (
        <>
          <MealScoreCard score={score} comment={comment} loading={scoring} />
          <div style={{ height: 20 }} />
        </>
      )}

      {/* Danh sách món */}
      <h2 className="font-inter text-[16px] font-bold" style={{ color: Colors.inkSoft }}>
        Món ăn ({items.length})
      </h2>
      <div style={{ height: 10 }} />
      {items.map((item) => (
        <div key={item.id} style={{ paddingBottom: 10 }}>
          <ItemRow item={item} onEdit={() => openItemSheet(item)} onRemove={() => removeItem(item)} />
        </div>
      ))}
      <div style={{ height: 6 }} />
      <NeuButton tone="secondaryButton" height={48} depth={NeuDepth.m} onClick={() => openItemSheet()}>
        <Icon name="add_rounded" size={20} color={Colors.inkSoft} />
        <span className="ml-1.5 font-inter text-[14px] font-semibold" style={{ color: Colors.inkSoft }}>
          Thêm món
        </span>
      </NeuButton>
      <div style={{ height: 28 }} />

      <div className="flex justify-center">
        <NeuButton
          tone="violetPink"
          width={220}
          height={54}
          loading={saving}
          onClick={items.length > 0 && !saving ? save : undefined}
        >
          <span className="font-baloo text-[16px] font-bold">Lưu bữa ăn</span>
        </NeuButton>
      </div>
    </div>
  );
}

function MacroRow({
  label,
  value,
  gradient,
  icon,
}: {
  label: string;
  value: string;
  gradient: string;
  icon: "water_drop_rounded" | "grain_rounded" | "fitness_center_rounded";
}) {
  return (
    <div className="flex items-center" style={{ paddingBottom: 10 }}>
      <div
        className="flex shrink-0 items-center justify-center rounded-full"
        style={{ width: 32, height: 32, background: gradient }}
      >
        <Icon name={icon} size={16} color={Colors.white} />
      </div>
      <div className="ml-2 min-w-0">
        <p className="font-inter text-[14px] font-bold" style={{ color: Colors.inkSoft }}>
          {value}
        </p>
        <p className="font-inter text-[11px]" style={{ color: Colors.ink2 }}>
          {label}
        </p>
      </div>
    </div>
  );
}

function ItemRow({ item, onEdit, onRemove }: { item: EditableItem; onEdit: () => void; onRemove: () => void }) {
  const qtyStr =
    item.quantity != null ? `${fmtNum(item.quantity)}${item.unit != null ? ` ${item.unit}` : ""}` : (item.unit ?? "");
  return (
    <NeuCard listItem>
      <div className="flex items-center">
        <button
          type="button"
          onClick={onEdit}
          aria-label={`Sửa món ${item.name}`}
          className="min-w-0 flex-1 cursor-pointer text-left"
        >
          <p className="font-inter text-[14px] font-semibold" style={{ color: Colors.inkSoft }}>
            {item.name}
          </p>
          <p className="font-inter text-[12px]" style={{ color: Colors.ink2, marginTop: 2 }}>
            {[qtyStr, `${item.calories.toFixed(0)} kcal`].filter(Boolean).join(" · ")}
          </p>
        </button>
        <NeuIconButton label={`Xoá món ${item.name}`} tone="errorSoft" size={38} onClick={onRemove}>
          <Icon name="delete_outline_rounded" size={18} color={Colors.danger} />
        </NeuIconButton>
      </div>
    </NeuCard>
  );
}
