// Chọn bữa của sheet gợi ý món.
import { motion } from "motion/react";
import { NeuInsetShell } from "@/components/neu";
import { MEAL_NAME, MEAL_TYPES, type MealType } from "@/lib/api/models";
import { Colors } from "@/lib/colors";

/** Chọn bữa: rãnh lõm 4 ô bằng nhau + thumb tím trượt; bữa đã ghi có chấm xanh. */
export function SuggestionsMealPicker({
  selected,
  logged,
  onSelect,
}: {
  selected: MealType | null;
  logged: MealType[];
  onSelect: (t: MealType) => void;
}) {
  const idx = selected ? MEAL_TYPES.indexOf(selected) : -1;
  return (
    <NeuInsetShell main height={46} radius={23} padding={4}>
      <div className="relative grid h-full grid-cols-4" role="tablist" aria-label="Chọn bữa">
        {idx >= 0 && (
          <motion.span
            aria-hidden
            className="absolute inset-y-0"
            style={{
              width: "25%",
              borderRadius: 19,
              background: `linear-gradient(to bottom, ${Colors.violet500}, ${Colors.violet700})`,
              boxShadow: "0 4px 10px rgba(109,40,217,0.35)",
            }}
            initial={false}
            animate={{ left: `${idx * 25}%` }}
            transition={{ type: "spring", stiffness: 420, damping: 34 }}
          />
        )}
        {MEAL_TYPES.map((t) => {
          const on = t === selected;
          return (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => onSelect(t)}
              className="relative flex cursor-pointer items-center justify-center"
              style={{ gap: 4 }}
            >
              <span
                className="font-baloo"
                style={{
                  fontSize: 13,
                  fontWeight: 700,
                  lineHeight: 1,
                  color: on ? Colors.white : Colors.plumText,
                  transition: "color 150ms",
                }}
              >
                {MEAL_NAME[t]}
              </span>
              {logged.includes(t) && (
                <span
                  aria-label="đã ghi"
                  className="block shrink-0 rounded-full"
                  style={{ width: 6, height: 6, background: on ? "#A7F3D0" : Colors.green600 }}
                />
              )}
            </button>
          );
        })}
      </div>
    </NeuInsetShell>
  );
}
