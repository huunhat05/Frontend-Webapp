"use client";

// Sheet "Gợi ý món còn thiếu" — port lib/widgets/nutrition/suggestions_sheet.dart.
//
// API (tương đương Dart `showSuggestionsSheet(context, {required DateTime date})`):
//
//   showSuggestionsSheet({ date, navigate }): Promise<void>
//     - date:     ngày cần gợi ý (Date, giờ máy). Giống tham số `date` của Dart.
//     - navigate: router.push của trang gọi. Dart dùng `context.push` / `showPaywall(context, ...)`,
//                 web không có BuildContext nên truyền hàm điều hướng vào
//                 (dùng cho nút "Hoàn thiện hồ sơ" → /profile/edit và paywall → /pro).
//     Promise resolve khi sheet đóng. Sau mỗi lần "Thêm vào nhật ký" thành công, dữ liệu
//     ngày [date] (và tháng/home) được làm mới bên trong qua invalidateNutrition(date).
//
//   <SuggestionsSheet date navigate onClose /> cũng được export (nội dung sheet).
//
// Ví dụ: const router = useRouter(); showSuggestionsSheet({ date: new Date(), navigate: router.push });

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { NeuButton, NeuCard, NeuInsetShell } from "@/components/neu";
import { Icon, type IconName } from "@/components/icons/Icon";
import { showSheet } from "@/components/overlay/overlay";
import { showPaywall } from "@/components/pro/Paywall";
import { toast } from "@/components/Toast";
import { ApiError, errorMessage } from "@/lib/api/client";
import { nutritionApi } from "@/lib/api/endpoints";
import {
  MEAL_NAME,
  MEAL_TYPES,
  suggestionToInput,
  type Macros,
  type MealType,
  type NutritionSuggestion,
  type SuggestionsResult,
} from "@/lib/api/models";
import { invalidateNutrition, markQuotaExhausted, qk, queryClient } from "@/lib/query";
import { formatApiDate } from "@/lib/format";
import { useMealSave } from "@/lib/mealSave";
import { NeuDepth } from "@/lib/neu";
import { Routes } from "@/lib/routes";

const INK = "#1F2937";
const MUTED = "#6B7280";

export interface ShowSuggestionsSheetOptions {
  date: Date;
  navigate: (href: string) => void;
}

export function showSuggestionsSheet({ date, navigate }: ShowSuggestionsSheetOptions): Promise<void> {
  return showSheet<void>((close) => <SuggestionsSheet date={date} navigate={navigate} onClose={() => close()} />, {
    bare: true,
    inShell: true,
  }).then(() => undefined);
}

type LoadStatus = "loading" | "error" | "loaded";

export function SuggestionsSheet({
  date,
  navigate,
  onClose,
}: {
  date: Date;
  navigate: (href: string) => void;
  onClose: () => void;
}) {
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

  const logged = result?.loggedMealTypes ?? [];
  const dayLabel = `${WEEKDAYS[date.getDay()]}, ${String(date.getDate()).padStart(2, "0")}/${String(date.getMonth() + 1).padStart(2, "0")}`;

  return (
    <div
      className="flex min-h-0 flex-col overflow-hidden"
      style={{
        background: "linear-gradient(to bottom, #F7F3FD 0%, #FFFFFF 140px)",
        borderRadius: "28px 28px 0 0",
        maxHeight: "85dvh",
        paddingBottom: "calc(16px + var(--sheet-bottom-inset, env(safe-area-inset-bottom)))",
      }}
    >
      <div style={{ padding: "12px 20px 0" }}>
        <div className="flex justify-center" style={{ marginBottom: 14 }}>
          <span className="block" style={{ width: 40, height: 4, borderRadius: 2, background: "#DDD6EA" }} />
        </div>
        <div className="flex items-center" style={{ gap: 12 }}>
          <div
            className="flex shrink-0 items-center justify-center rounded-full"
            style={{ width: 40, height: 40, background: "linear-gradient(to bottom right, #A78BFA, #818CF8)" }}
          >
            <Icon name="restaurant_menu_rounded" size={21} color="#fff" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-baloo" style={{ fontSize: 19, fontWeight: 700, color: INK, lineHeight: 1.25 }}>
              Gợi ý món còn thiếu
            </h2>
            <p className="font-inter" style={{ fontSize: 12, color: MUTED }}>
              AI gợi ý cho {dayLabel}
            </p>
          </div>
        </div>
        <div style={{ marginTop: 16 }}>
          <MealPicker selected={selected} logged={logged} onSelect={selectMealType} />
        </div>
      </div>

      <div
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
        style={{ padding: "16px 20px 4px", marginTop: 4, borderTop: "1px solid #EFEAF6" }}
      >
        {status === "loading" && <LoadingSkeleton />}
        {status === "error" && (
          <ErrorBody error={error} onClose={onClose} navigate={navigate} onRetry={() => void load()} />
        )}
        {status === "loaded" && result && (
          <Loaded
            result={result}
            added={added}
            addingAny={addingAny}
            onAdd={addSuggestion}
            onMore={() => void load({ refresh: true })}
          />
        )}
      </div>
    </div>
  );
}

const WEEKDAYS = ["Chủ nhật", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7"];

/** Chọn bữa: rãnh lõm 4 ô bằng nhau + thumb tím trượt; bữa đã ghi có chấm xanh. */
function MealPicker({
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
              background: "linear-gradient(to bottom, #8B5CF6, #6D28D9)",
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
                style={{ fontSize: 13, fontWeight: 700, lineHeight: 1, color: on ? "#FFFFFF" : "#4B4560", transition: "color 150ms" }}
              >
                {MEAL_NAME[t]}
              </span>
              {logged.includes(t) && (
                <span
                  aria-label="đã ghi"
                  className="block shrink-0 rounded-full"
                  style={{ width: 6, height: 6, background: on ? "#A7F3D0" : "#16A34A" }}
                />
              )}
            </button>
          );
        })}
      </div>
    </NeuInsetShell>
  );
}

function LoadingSkeleton() {
  return (
    <div role="status" aria-label="Đang tải gợi ý" className="flex flex-col" style={{ gap: 12 }}>
      {[44, 76, 132, 132].map((h, i) => (
        <div key={i} className="animate-pulse" style={{ height: h, borderRadius: 18, background: "#F1ECF8" }} />
      ))}
    </div>
  );
}

function ErrorBody({
  error,
  onClose,
  navigate,
  onRetry,
}: {
  error: ApiError | null;
  onClose: () => void;
  navigate: (href: string) => void;
  onRetry: () => void;
}) {
  const code = error?.code;
  if (code === "profile_incomplete") {
    return (
      <MessageBlock
        icon="person_outline_rounded"
        message={error!.friendlyMessage}
        actionLabel="Hoàn thiện hồ sơ"
        onAction={() => {
          onClose();
          navigate(Routes.profileEdit);
        }}
      />
    );
  }
  if (code === "ai_suggestion_limit_exceeded") {
    return (
      <MessageBlock
        icon="hourglass_bottom_rounded"
        message={`${error!.friendlyMessage}.\nLượt mới có lúc 0h, hoặc nâng cấp Pro để gợi ý thêm ngay.`}
        actionLabel="Nâng cấp Pro"
        onAction={() => void showPaywall("suggestionLimit", navigate)}
      />
    );
  }
  return (
    <MessageBlock
      icon="cloud_off_rounded"
      message={error?.friendlyMessage ?? "Có lỗi xảy ra, vui lòng thử lại."}
      actionLabel="Thử lại"
      onAction={onRetry}
    />
  );
}

function MessageBlock({
  icon,
  message,
  actionLabel,
  onAction,
}: {
  icon: IconName;
  message: string;
  actionLabel: string;
  onAction: () => void;
}) {
  return (
    <div className="flex flex-col items-center" style={{ padding: "32px 0" }}>
      <Icon name={icon} size={40} color="#9CA3AF" />
      <p
        className="whitespace-pre-line text-center font-inter"
        style={{ marginTop: 14, fontSize: 14, fontWeight: 500, color: INK, lineHeight: 1.5 }}
      >
        {message}
      </p>
      <div style={{ marginTop: 18 }}>
        <NeuButton tone="violetPink" width={200} height={48} onClick={onAction}>
          <span className="font-baloo" style={{ fontSize: 16, fontWeight: 700 }}>
            {actionLabel}
          </span>
        </NeuButton>
      </div>
    </div>
  );
}

const f0 = (v: number) => v.toFixed(0);

function Loaded({
  result,
  added,
  addingAny,
  onAdd,
  onMore,
}: {
  result: SuggestionsResult;
  added: Set<string>;
  addingAny: boolean;
  onAdd: (s: NutritionSuggestion) => void;
  onMore: () => void;
}) {
  const r: Macros = result.remaining;
  return (
    <div>
      {result.summary && (
        <div className="flex" style={{ gap: 10, padding: "12px 14px", borderRadius: 16, background: "#F5F0FD" }}>
          <span className="flex shrink-0" style={{ marginTop: 1 }}>
            <Icon name="lightbulb_rounded" size={18} color="#8B5CF6" />
          </span>
          <p className="font-inter" style={{ fontSize: 13, color: "#3F3A52", lineHeight: 1.45 }}>
            {result.summary}
          </p>
        </div>
      )}

      <p className="font-inter" style={{ marginTop: 16, fontSize: 12, fontWeight: 700, color: MUTED, letterSpacing: 0.2 }}>
        CÒN THIẾU TRONG NGÀY
      </p>
      <div className="grid grid-cols-4" style={{ gap: 8, marginTop: 8 }}>
        <MacroTile label="Calo" value={f0(r.calories)} unit="kcal" color="#7C3AED" bg="#F1EAFE" />
        <MacroTile label="Đạm" value={f0(r.proteinG)} unit="g" color="#D97706" bg="#FEF3E2" />
        <MacroTile label="Béo" value={f0(r.fatG)} unit="g" color="#CA8A04" bg="#FEF9DC" />
        <MacroTile label="Bột" value={f0(r.carbsG)} unit="g" color="#16A34A" bg="#E8F8EE" />
      </div>

      <div className="flex items-baseline" style={{ marginTop: 20, marginBottom: 10 }}>
        <p className="min-w-0 flex-1 font-inter" style={{ fontSize: 12, fontWeight: 700, color: MUTED, letterSpacing: 0.2 }}>
          MÓN GỢI Ý
        </p>
        {result.suggestions.length > 0 && (
          <span className="font-inter" style={{ fontSize: 12, color: MUTED }}>
            {result.suggestions.length} món
          </span>
        )}
      </div>
      {result.suggestions.length === 0 ? (
        <div className="flex flex-col items-center" style={{ padding: "20px 0" }}>
          <Icon name="check_circle_outline_rounded" size={36} color="#16A34A" />
          <p className="font-inter" style={{ marginTop: 8, fontSize: 13, fontWeight: 600, color: INK }}>
            Không cần ăn thêm cho bữa này
          </p>
        </div>
      ) : (
        <div className="flex flex-col" style={{ gap: 12 }}>
          {result.suggestions.map((s, i) => (
            <SuggestionCard key={`${s.name}-${i}`} suggestion={s} added={added.has(s.name)} loading={addingAny} onAdd={() => onAdd(s)} />
          ))}
        </div>
      )}

      <div style={{ marginTop: 18 }}>
        <NeuButton tone="secondaryButton" height={48} onClick={onMore}>
          <span className="inline-flex items-center" style={{ gap: 6 }}>
            <Icon name="refresh_rounded" size={19} color="#5826A8" />
            <span className="font-baloo" style={{ fontSize: 15, fontWeight: 700, color: INK }}>
              Gợi ý khác
            </span>
          </span>
        </NeuButton>
      </div>
      <p className="text-center font-inter" style={{ marginTop: 8, fontSize: 11.5, color: MUTED }}>
        Còn {result.remainingToday} lượt gợi ý AI hôm nay
      </p>
    </div>
  );
}

function MacroTile({ label, value, unit, color, bg }: { label: string; value: string; unit: string; color: string; bg: string }) {
  return (
    <div className="flex min-w-0 flex-col items-center" style={{ padding: "10px 4px 9px", borderRadius: 14, background: bg }}>
      <span className="max-w-full truncate font-inter" style={{ fontSize: 15, fontWeight: 800, color: INK, lineHeight: 1.2 }}>
        {value}
        <span style={{ fontSize: 10.5, fontWeight: 600, color: MUTED }}> {unit}</span>
      </span>
      <span className="font-inter" style={{ marginTop: 3, fontSize: 11, fontWeight: 600, color }}>
        {label}
      </span>
    </div>
  );
}

const fmtNum = (v: number) => (Number.isInteger(v) ? v.toFixed(0) : String(v));

function MacroPill({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <span
      className="inline-flex items-center font-inter"
      style={{ gap: 4, fontSize: 11.5, fontWeight: 600, color: "#4B4560", padding: "3px 8px", borderRadius: 999, background: "#F4F1F8" }}
    >
      <span className="block rounded-full" style={{ width: 6, height: 6, background: color }} />
      {label} {f0(value)}g
    </span>
  );
}

function SuggestionCard({
  suggestion: s,
  added,
  loading,
  onAdd,
}: {
  suggestion: NutritionSuggestion;
  added: boolean;
  loading: boolean;
  onAdd: () => void;
}) {
  const qty = s.quantity != null ? `${fmtNum(s.quantity)}${s.unit != null ? ` ${s.unit}` : ""}` : (s.unit ?? "");
  return (
    <NeuCard radius={20} depth={NeuDepth.m} padding="14px 14px 14px">
      <div className="flex items-start" style={{ gap: 10 }}>
        <div className="min-w-0 flex-1">
          <p className="font-inter" style={{ fontSize: 14.5, fontWeight: 700, color: INK, lineHeight: 1.35 }}>
            {s.name}
          </p>
          {qty && (
            <p className="font-inter" style={{ marginTop: 2, fontSize: 12, color: MUTED }}>
              {qty}
            </p>
          )}
        </div>
        <span
          className="shrink-0 font-inter"
          style={{ fontSize: 12.5, fontWeight: 800, color: "#6D28D9", padding: "4px 10px", borderRadius: 999, background: "#F1EAFE" }}
        >
          {f0(s.calories)} kcal
        </span>
      </div>
      <div className="flex flex-wrap" style={{ gap: 6, marginTop: 10 }}>
        <MacroPill label="Đạm" value={s.proteinG} color="#D97706" />
        <MacroPill label="Béo" value={s.fatG} color="#EAB308" />
        <MacroPill label="Bột" value={s.carbsG} color="#16A34A" />
      </div>
      {s.reason && (
        <p className="font-inter" style={{ marginTop: 10, fontSize: 12.5, color: "#57506A", lineHeight: 1.45 }}>
          {s.reason}
        </p>
      )}
      <div style={{ marginTop: 12 }}>
        <NeuButton
          tone={added ? "success" : "violetPink"}
          height={42}
          depth={NeuDepth.m}
          loading={loading && !added}
          onClick={added ? undefined : onAdd}
        >
          <span className="inline-flex items-center" style={{ gap: 6 }}>
            <Icon name={added ? "check_rounded" : "add_rounded"} size={18} color="#fff" />
            <span className="font-baloo" style={{ fontSize: 14, fontWeight: 700 }}>
              {added ? "Đã thêm vào nhật ký" : "Thêm vào nhật ký"}
            </span>
          </span>
        </NeuButton>
      </div>
    </NeuCard>
  );
}
