// Hook tải gợi ý món (AI) + chọn bữa + thêm món vào nhật ký.
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "@/components/Toast";
import { ApiError, errorMessage } from "@/lib/api/client";
import { nutritionApi } from "@/lib/api/endpoints";
import { suggestionToInput, type MealType, type NutritionSuggestion, type SuggestionsResult } from "@/lib/api/models";
import { invalidateNutrition, markQuotaExhausted, qk, queryClient } from "@/lib/query";
import { formatApiDate } from "@/lib/format";
import { useMealSave } from "@/lib/mealSave";

export type LoadStatus = "loading" | "error" | "loaded";

export function useSuggestions(date: Date) {
  const [status, setStatus] = useState<LoadStatus>("loading");
  const [error, setError] = useState<ApiError | null>(null);
  const [result, setResult] = useState<SuggestionsResult | null>(null);
  const [selected, setSelected] = useState<MealType | null>(null);
  const [added, setAdded] = useState<Set<string>>(new Set());
  const [addingAny, setAddingAny] = useState(false);
  const mealSave = useMealSave();
  const alive = useRef(true);
  const selectedRef = useRef<MealType | null>(null);

  useEffect(() => {
    selectedRef.current = selected;
  }, [selected]);

  // Không setState đồng bộ: lần đầu status đã là "loading"; các lần sau gọi qua load().
  const run = useCallback(
    async (opts: { refresh?: boolean; mealType?: MealType | null } = {}) => {
      try {
        const mealType = opts.mealType !== undefined ? opts.mealType : selectedRef.current;
        const r = await nutritionApi.suggestions(date, mealType, opts.refresh ?? false);
        if (!alive.current) return;
        setResult(r);
        setSelected(r.mealType ?? mealType ?? null);
        setStatus("loaded");
        setAdded(new Set());
        if (!r.cached) queryClient.invalidateQueries({ queryKey: qk.entitlements });
      } catch (e) {
        if (!alive.current) return;
        setError(e instanceof ApiError ? e : new ApiError("unknown_error", "Có lỗi xảy ra, vui lòng thử lại."));
        setStatus("error");
        if (e instanceof ApiError && e.code === "ai_suggestion_limit_exceeded") markQuotaExhausted("suggestion");
      }
    },
    [date],
  );

  const load = useCallback(
    (opts: { refresh?: boolean; mealType?: MealType | null } = {}) => {
      setStatus("loading");
      return run(opts);
    },
    [run],
  );

  useEffect(() => {
    alive.current = true;
    void run();
    return () => {
      alive.current = false;
    };
  }, [run]);

  const selectMealType = (t: MealType) => {
    if (t === selected) return;
    setSelected(t);
    void load({ mealType: t });
  };

  const addSuggestion = async (s: NutritionSuggestion) => {
    if (!selected || addingAny) return;
    setAddingAny(true);
    try {
      const items = [suggestionToInput(s)];
      await mealSave({ date: formatApiDate(date), mealType: selected, items }, (idempotencyKey) =>
        nutritionApi.addMealItems({ date, mealType: selected, items, idempotencyKey }),
      );
      invalidateNutrition(date);
      if (!alive.current) return;
      setAdded((prev) => new Set(prev).add(s.name));
      toast.success(`Đã thêm "${s.name}" vào nhật ký`);
    } catch (e) {
      if (alive.current) toast.error(errorMessage(e));
    } finally {
      if (alive.current) setAddingAny(false);
    }
  };

  return { status, error, result, selected, added, addingAny, load, selectMealType, addSuggestion };
}
