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
import { NeuButton, NeuCard, NeuChip } from "@/components/neu";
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
      await nutritionApi.addMealItems({ date, mealType: selected, items: [suggestionToInput(s)] });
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

  return (
    <div
      className="flex min-h-0 flex-col overflow-hidden"
      style={{
        background: "#FFFFFF",
        borderRadius: "28px 28px 0 0",
        maxHeight: "85dvh",
        padding: "12px 20px calc(20px + var(--sheet-bottom-inset, env(safe-area-inset-bottom)))",
      }}
    >
      <div className="flex justify-center" style={{ marginBottom: 16 }}>
        <span className="block" style={{ width: 40, height: 4, borderRadius: 2, background: "#E5E7EB" }} />
      </div>
      <h2 className="font-baloo" style={{ fontSize: 18, fontWeight: 700, color: INK, lineHeight: 1.5 }}>
        Gợi ý món còn thiếu
      </h2>
      <div style={{ height: 14 }} />

      {/* Chọn bữa: cuộn ngang, chừa lề để bóng chip không bị cắt */}
      <div className="no-scrollbar overflow-x-auto" style={{ margin: "-6px -20px", padding: "6px 20px" }}>
        <div className="flex" style={{ width: "max-content", gap: 8 }}>
          {MEAL_TYPES.map((t) => (
            <NeuChip key={t} selected={t === selected} onClick={() => selectMealType(t)} label={MEAL_NAME[t]}>
              <span className="flex items-center">
                {logged.includes(t) && (
                  <span style={{ marginRight: 4, display: "flex" }}>
                    <Icon name="check_circle_rounded" size={14} color="#16A34A" />
                  </span>
                )}
                <span className="font-baloo" style={{ fontSize: 12, fontWeight: 700, color: INK, lineHeight: 1.1 }}>
                  {MEAL_NAME[t]}
                </span>
              </span>
            </NeuChip>
          ))}
        </div>
      </div>
      <div style={{ height: 14 }} />

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {status === "loading" && (
          <div className="flex justify-center" style={{ padding: "48px 0" }}>
            <LoadingRing />
          </div>
        )}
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

function LoadingRing() {
  return (
    <svg width={36} height={36} viewBox="0 0 36 36" className="animate-spin" role="status" aria-label="Đang tải">
      <circle cx={18} cy={18} r={16} fill="none" stroke="#A78BFA" strokeOpacity={0.2} strokeWidth={4} />
      <circle
        cx={18}
        cy={18}
        r={16}
        fill="none"
        stroke="#A78BFA"
        strokeWidth={4}
        strokeLinecap="round"
        strokeDasharray="30 101"
      />
    </svg>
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
      <p className="font-inter" style={{ fontSize: 13, color: INK, lineHeight: 1.4 }}>
        {result.summary}
      </p>
      <div style={{ height: 12 }} />
      <NeuCard radius={18} depth={NeuDepth.m} padding="10px 14px">
        <div className="flex flex-wrap" style={{ columnGap: 14, rowGap: 6 }}>
          <RemainingChip label="Calo" value={`${f0(r.calories)} kcal`} />
          <RemainingChip label="Đạm" value={`${f0(r.proteinG)}g`} />
          <RemainingChip label="Béo" value={`${f0(r.fatG)}g`} />
          <RemainingChip label="Bột" value={`${f0(r.carbsG)}g`} />
        </div>
      </NeuCard>
      <div style={{ height: 16 }} />
      {result.suggestions.length === 0 ? (
        <div className="flex flex-col items-center" style={{ padding: "20px 0" }}>
          <Icon name="check_circle_outline_rounded" size={36} color="#16A34A" />
          <p className="font-inter" style={{ marginTop: 8, fontSize: 13, fontWeight: 600, color: INK }}>
            Không cần ăn thêm cho bữa này
          </p>
        </div>
      ) : (
        result.suggestions.map((s, i) => (
          <div key={`${s.name}-${i}`} style={{ marginBottom: 10 }}>
            <SuggestionCard suggestion={s} added={added.has(s.name)} loading={addingAny} onAdd={() => onAdd(s)} />
          </div>
        ))
      )}
      <div style={{ height: 6 }} />
      <NeuButton tone="secondaryButton" height={48} onClick={onMore}>
        <span className="font-baloo" style={{ fontSize: 16, fontWeight: 700, color: INK }}>
          Gợi ý khác
        </span>
      </NeuButton>
      <p className="text-center font-inter" style={{ marginTop: 6, fontSize: 11, color: MUTED }}>
        Còn {result.remainingToday} lượt gợi ý AI hôm nay
      </p>
    </div>
  );
}

function RemainingChip({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col">
      <span className="font-inter" style={{ fontSize: 13, fontWeight: 700, color: INK }}>
        {value}
      </span>
      <span className="font-inter" style={{ fontSize: 10, color: MUTED }}>
        còn thiếu · {label}
      </span>
    </div>
  );
}

const fmtNum = (v: number) => (Number.isInteger(v) ? v.toFixed(0) : String(v));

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
  const detail = [qty, `P ${f0(s.proteinG)}g · F ${f0(s.fatG)}g · C ${f0(s.carbsG)}g`].filter(Boolean).join(" · ");
  return (
    <NeuCard listItem>
      <div className="flex items-start">
        <span className="min-w-0 flex-1 font-inter" style={{ fontSize: 14, fontWeight: 700, color: INK }}>
          {s.name}
        </span>
        <span className="font-inter" style={{ fontSize: 13, fontWeight: 700, color: INK }}>
          {f0(s.calories)} kcal
        </span>
      </div>
      <p className="font-inter" style={{ marginTop: 2, fontSize: 11.5, color: MUTED }}>
        {detail}
      </p>
      {s.reason && (
        <p className="font-inter" style={{ marginTop: 6, fontSize: 12, fontStyle: "italic", color: INK }}>
          {s.reason}
        </p>
      )}
      <div style={{ marginTop: 10 }}>
        <NeuButton
          tone={added ? "success" : "violetPink"}
          height={42}
          loading={loading && !added}
          onClick={added ? undefined : onAdd}
        >
          <span className="font-baloo" style={{ fontSize: 14, fontWeight: 700 }}>
            {added ? "Đã thêm" : "Thêm vào nhật ký"}
          </span>
        </NeuButton>
      </div>
    </NeuCard>
  );
}
