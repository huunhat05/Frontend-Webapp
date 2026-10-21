"use client";

// Port nutrition_result_screen.dart: nhập ghi chú → AI phân tích ảnh → sửa
// món / loại bữa / ngày → chấm điểm lại (debounce) → lưu bữa ăn.
// Ảnh lấy từ useCapture (camera đặt vào); không có ảnh (vd tải lại trang) →
// quay lại camera.

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { NeuButton, NeuCard, NeuChip, NeuIconButton, NeuInsetShell, NeuSurface, NeuTextField } from "@/components/neu";
import { Icon } from "@/components/icons/Icon";
import { DesktopFrame } from "@/components/nav/MainShell";
import { toast } from "@/components/Toast";
import { SheetHandle, showSheet } from "@/components/overlay/overlay";
import { showPaywall } from "@/components/pro/Paywall";
import { Ring } from "@/components/camera/Ring";
import { MealFlagsRow, MealScoreCard } from "@/components/nutrition/MealScoreCard";
import { DebouncedRequestRunner } from "@/components/nutrition/debouncedRequestRunner";
import { ApiError } from "@/lib/api/client";
import { nutritionApi } from "@/lib/api/endpoints";
import {
  MEAL_NAME,
  MEAL_TYPES,
  type FoodAnalysisItem,
  type MealFlag,
  type MealItemInput,
  type MealScore,
  type MealType,
} from "@/lib/api/models";
import { invalidateNutrition, markQuotaExhausted, qk, queryClient } from "@/lib/query";
import { parseApiDate, formatApiDate } from "@/lib/format";
import { NeuDepth, NeuTones } from "@/lib/neu";
import { Routes } from "@/lib/routes";
import { canGoBack } from "@/lib/navHistory";
import { useBreakpoint } from "@/lib/useBreakpoint";
import { useCapture } from "@/stores/capture";

// ─── Màu cục bộ ──────────────────────────────────────────────────────────────

const CARD_GRADIENT = "linear-gradient(to bottom right, #E9D5FF, #FBCFE8)";
const PURPLE_GRADIENT = "linear-gradient(to bottom right, #A78BFA, #818CF8)";
const YELLOW_GRADIENT = "linear-gradient(to right, #FCD34D, #FBBF24)";
const GREEN_GRADIENT = "linear-gradient(to right, #34D399, #22C55E)";
const INK = "#1F2937";
const MUTED = "#6B7280";
const MAX_NOTE_LENGTH = 200;

/** Suy ra loại bữa mặc định theo giờ local hiện tại. */
function defaultMealType(now: Date): MealType {
  const hour = now.getHours();
  if (hour < 10) return "BREAKFAST";
  if (hour < 14) return "LUNCH";
  if (hour < 17) return "SNACK";
  return "DINNER";
}

interface EditableItem {
  id: string;
  name: string;
  quantity: number | null;
  unit: string | null;
  calories: number;
  proteinG: number;
  fatG: number;
  carbsG: number;
}

const fromAnalysis = (item: FoodAnalysisItem, index: number): EditableItem => ({
  id: `ai_${index}`,
  name: item.name,
  quantity: item.quantity,
  unit: item.unit,
  calories: item.calories,
  proteinG: item.proteinG,
  fatG: item.fatG,
  carbsG: item.carbsG,
});

const toInput = (i: EditableItem): MealItemInput => ({
  name: i.name,
  quantity: i.quantity,
  unit: i.unit,
  calories: i.calories,
  proteinG: i.proteinG,
  fatG: i.fatG,
  carbsG: i.carbsG,
});

const fmtNum = (v: number) => (Number.isInteger(v) ? v.toFixed(0) : String(v));

type Status = "input" | "analyzing" | "error" | "noFood" | "success";

/** Thông báo lỗi thân thiện theo mã lỗi backend. */
function friendlyErrorMessage(e: ApiError): string {
  switch (e.code) {
    case "ai_daily_limit_exceeded":
      return "Bạn đã dùng hết lượt phân tích AI hôm nay.\nLượt mới có lúc 0h, hoặc nâng cấp Pro để chụp tiếp ngay.";
    case "invalid_image":
      return "Ảnh không hợp lệ. Vui lòng chụp lại ảnh khác\n(JPEG/PNG/WEBP, tối đa 8MB).";
    case "ai_not_configured":
      return "Tính năng phân tích AI hiện chưa khả dụng.\nVui lòng thử lại sau.";
    case "ai_analysis_failed":
      return "AI không thể phân tích ảnh này.\nVui lòng thử lại.";
    case "network_timeout":
      return "Kết nối quá hạn — việc phân tích có thể mất một chút thời gian.\nVui lòng thử lại.";
    case "network_error":
      return "Không thể kết nối máy chủ, kiểm tra mạng và thử lại.";
    default:
      return e.friendlyMessage;
  }
}

// ─── Màn hình ────────────────────────────────────────────────────────────────

export function NutritionResultScreen() {
  const router = useRouter();
  const { isDesktop } = useBreakpoint();
  const blob = useCapture((s) => s.blob);
  const url = useCapture((s) => s.url);

  const [status, setStatus] = useState<Status>("input");
  const [note, setNote] = useState("");
  const [error, setError] = useState<ApiError | null>(null);
  const [description, setDescription] = useState<string | null>(null);
  const [imageKey, setImageKey] = useState<string | null>(null);
  const [items, setItems] = useState<EditableItem[]>([]);
  const nextManualId = useRef(0);

  // Chấm điểm bữa ăn
  const [flags, setFlags] = useState<MealFlag[]>([]);
  const [comment, setComment] = useState<string | null>(null);
  const [score, setScore] = useState<MealScore | null>(null);
  const [scoring, setScoring] = useState(false);
  const [scoreRunner] = useState(() => new DebouncedRequestRunner<MealScore | null>());
  // Điểm QUALITY (0-15) AI chấm lúc phân tích ảnh — gửi lại khi chấm lại / lưu.
  const [aiQuality, setAiQuality] = useState<number | null>(null);

  const [mealType, setMealType] = useState<MealType>(() => defaultMealType(new Date()));
  const [date, setDate] = useState<Date>(() => new Date());
  const [saving, setSaving] = useState(false);

  const saved = useRef(false);
  const dateInput = useRef<HTMLInputElement>(null);

  useEffect(() => () => scoreRunner.dispose(), [scoreRunner]);

  // Không có ảnh (tải lại trang...) → quay lại camera.
  useEffect(() => {
    if (!blob && !saved.current) router.replace(Routes.mainCamera);
  }, [blob, router]);

  // Lưu xong → rời màn → thu hồi ảnh.
  useEffect(
    () => () => {
      if (saved.current) useCapture.getState().clearCapture();
    },
    [],
  );

  /** Gọi lại POST /meals/score (debounce 400ms) mỗi khi sửa/xoá/thêm món hoặc đổi loại bữa. */
  const scheduleRescore = (nextItems: EditableItem[], nextMealType: MealType) => {
    if (nextItems.length === 0) {
      scoreRunner.cancel();
      setScore(null);
      setScoring(false);
      return;
    }
    setScoring(true);
    scoreRunner.schedule({
      request: () => nutritionApi.scoreMeal(nextMealType, nextItems.map(toInput), flags, aiQuality ?? undefined),
      onResult: (result) => {
        setScore(result);
        setScoring(false);
      },
      // Giữ điểm cũ khi rescore lỗi — chỉ tắt chỉ báo loading.
      onError: () => setScoring(false),
    });
  };

  // ── Phân tích ảnh ──────────────────────────────────────────────────────────

  const analyze = async () => {
    if (!blob) return;
    (document.activeElement as HTMLElement | null)?.blur();
    setStatus("analyzing");
    setError(null);
    try {
      const result = await nutritionApi.analyzeImage(blob, { note, mealType });
      // Cập nhật "còn x lượt" — chạy ngầm, không chờ.
      queryClient.invalidateQueries({ queryKey: qk.entitlements });

      if (!result.food) {
        setStatus("noFood");
        setDescription(result.description);
        return;
      }
      setStatus("success");
      setDescription(result.description);
      setImageKey(result.imageKey);
      setItems(result.items.map(fromAnalysis));
      setFlags(result.flags);
      setComment(result.comment);
      setScore(result.score);
      setAiQuality(result.quality);
      setMealType(result.mealType ?? mealType);
    } catch (e) {
      if (e instanceof ApiError) {
        setStatus("error");
        setError(e);
        if (e.code === "ai_daily_limit_exceeded") {
          markQuotaExhausted("photo");
          showPaywall("photoLimit", router.push);
        }
      } else {
        setStatus("error");
        setError(new ApiError("unknown_error", "Có lỗi xảy ra, vui lòng thử lại."));
      }
    }
  };

  const retake = () => {
    if (canGoBack()) router.back();
    else router.replace(Routes.mainCamera);
  };

  // ── Chỉnh sửa danh sách món ────────────────────────────────────────────────

  const openItemSheet = async (existing?: EditableItem) => {
    const result = await showSheet<MealItemInput>((close) => <LocalMealItemSheet existing={existing} onSubmit={close} />, { bare: true });
    if (!result) return;
    const edited: EditableItem = { id: existing?.id ?? `manual_${nextManualId.current++}`, ...result };
    let next: EditableItem[];
    if (existing) {
      const index = items.findIndex((i) => i.id === existing.id);
      next = index === -1 ? items : items.map((i, k) => (k === index ? edited : i));
    } else {
      next = [...items, edited];
    }
    setItems(next);
    scheduleRescore(next, mealType);
  };

  const removeItem = (item: EditableItem) => {
    const next = items.filter((i) => i.id !== item.id);
    setItems(next);
    scheduleRescore(next, mealType);
  };

  const changeMealType = (type: MealType) => {
    setMealType(type);
    scheduleRescore(items, type);
  };

  // ── Chọn ngày ──────────────────────────────────────────────────────────────

  const pickDate = () => {
    const el = dateInput.current;
    if (!el) return;
    try {
      el.showPicker();
    } catch {
      el.focus();
      el.click();
    }
  };

  const now = new Date();
  const minDate = formatApiDate(new Date(now.getFullYear() - 1, 0, 1));
  const maxDate = formatApiDate(now);

  // ── Lưu bữa ăn ─────────────────────────────────────────────────────────────

  const totalCalories = items.reduce((s, i) => s + i.calories, 0);
  const totalProtein = items.reduce((s, i) => s + i.proteinG, 0);
  const totalFat = items.reduce((s, i) => s + i.fatG, 0);
  const totalCarbs = items.reduce((s, i) => s + i.carbsG, 0);

  const save = async () => {
    if (saving || items.length === 0) return;
    setSaving(true);
    try {
      await nutritionApi.addMealItems({
        date,
        mealType,
        items: items.map(toInput),
        source: "AI",
        imageKey: imageKey ?? undefined,
        flags,
        aiQuality: aiQuality ?? undefined,
      });
      invalidateNutrition(date);
      toast.success("Đã lưu bữa ăn");
      saved.current = true;
      router.replace(Routes.mainHome);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.friendlyMessage : "Có lỗi xảy ra, vui lòng thử lại.");
    } finally {
      setSaving(false);
    }
  };

  // ── Build ──────────────────────────────────────────────────────────────────

  if (!blob || !url) return <div className="min-h-dvh bg-white" />;

  const headerPhoto = (size: number) => (
    <div className="flex justify-center" style={{ paddingBottom: NeuDepth.s }}>
      <NeuSurface
        tone={NeuTones.lavenderCard}
        radius={20}
        depth={NeuDepth.s}
        width={size}
        height={size}
        style={{ padding: 3, background: CARD_GRADIENT }}
      >
        <div className="h-full w-full overflow-hidden" style={{ borderRadius: 17 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt="Ảnh món ăn" width={size} height={size} className="h-full w-full object-cover" />
        </div>
      </NeuSurface>
    </div>
  );

  const body = (() => {
    switch (status) {
      case "input":
        return (
          <NoteInput
            note={note}
            onNote={setNote}
            onAnalyze={analyze}
            onRetake={retake}
          />
        );
      case "analyzing":
        return <Analyzing />;
      case "error":
        return (
          <div className="flex justify-center">
            <NeuCard tone={NeuTones.lavenderCard} padding="28px 20px 24px" className="w-full">
              <div className="flex flex-col items-center">
                <Icon name="error_outline_rounded" size={40} color="#B91C1C" />
                <p
                  className="whitespace-pre-line text-center font-inter text-[14px] font-medium"
                  style={{ color: INK, marginTop: 14 }}
                >
                  {error ? friendlyErrorMessage(error) : "Có lỗi xảy ra, vui lòng thử lại."}
                </p>
                <div className="flex w-full" style={{ gap: 12, marginTop: 22 }}>
                  <div className="min-w-0 flex-1">
                    <NeuButton tone="secondaryButton" height={50} onClick={retake}>
                      <ButtonLabel>Chụp lại</ButtonLabel>
                    </NeuButton>
                  </div>
                  <div className="min-w-0 flex-1">
                    {error?.code === "ai_daily_limit_exceeded" ? (
                      <NeuButton tone="violetPink" height={50} onClick={() => showPaywall("photoLimit", router.push)}>
                        <ButtonLabel>Nâng cấp Pro</ButtonLabel>
                      </NeuButton>
                    ) : (
                      <NeuButton tone="violetPink" height={50} onClick={analyze}>
                        <ButtonLabel>Thử lại</ButtonLabel>
                      </NeuButton>
                    )}
                  </div>
                </div>
              </div>
            </NeuCard>
          </div>
        );
      case "noFood":
        return (
          <div className="flex justify-center">
            <NeuCard tone={NeuTones.lavenderCard} padding="28px 20px 24px" className="w-full">
              <div className="flex flex-col items-center">
                <Icon name="no_food_rounded" size={40} color="#9CA3AF" />
                <p className="font-inter text-[16px] font-bold" style={{ color: INK, marginTop: 14 }}>
                  Không nhận diện được món ăn
                </p>
                {description && (
                  <p className="text-center font-inter text-[13px]" style={{ color: MUTED, marginTop: 8 }}>
                    {description}
                  </p>
                )}
                <div className="w-full" style={{ marginTop: 22 }}>
                  <NeuButton tone="violetPink" height={50} onClick={retake}>
                    <ButtonLabel>Chụp lại</ButtonLabel>
                  </NeuButton>
                </div>
              </div>
            </NeuCard>
          </div>
        );
      case "success":
        return (
          <div>
            {description && (
              <>
                <p className="font-inter text-[15px] font-semibold" style={{ color: INK }}>
                  {description}
                </p>
                <div style={{ height: 16 }} />
              </>
            )}

            {/* Bữa + ngày */}
            <div className="flex" style={{ gap: 8 }} role="group" aria-label="Loại bữa">
              {MEAL_TYPES.map((type) => (
                <NeuChip key={type} selected={type === mealType} onClick={() => changeMealType(type)}>
                  <span className="font-baloo text-[12px] font-bold" style={{ color: "#111827", lineHeight: 1.1 }}>
                    {MEAL_NAME[type]}
                  </span>
                </NeuChip>
              ))}
            </div>
            {score?.mealBudgetCalories != null && (
              <p className="font-inter text-[12px]" style={{ color: MUTED, marginTop: 6 }}>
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
                <Icon name="calendar_today_rounded" size={16} color={MUTED} />
                <span className="ml-2 font-inter text-[14px] font-medium" style={{ color: INK }}>
                  {formatDmy(date)}
                </span>
                <span className="ml-1.5 flex">
                  <Icon name="keyboard_arrow_down_rounded" size={18} color={MUTED} />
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
              <h2 className="font-inter text-[16px] font-bold" style={{ color: INK }}>
                Calo &amp; dinh dưỡng
              </h2>
              <div className="flex" style={{ gap: 16, marginTop: 16 }}>
                <div style={{ flex: 4 }} className="min-w-0">
                  <NeuCard radius={20} depth={NeuDepth.m} padding="16px 12px">
                    <div className="flex flex-col items-center">
                      <div className="flex items-center justify-center rounded-full" style={{ width: 52, height: 52, background: PURPLE_GRADIENT }}>
                        <Icon name="bolt" size={26} color="#fff" />
                      </div>
                      <p className="text-center" style={{ marginTop: 10 }}>
                        <span className="font-inter text-[26px] font-extrabold" style={{ color: INK }}>
                          {totalCalories.toFixed(0)}
                        </span>
                        <span className="font-inter text-[12px]" style={{ color: MUTED }}>
                          {" "}
                          kcal
                        </span>
                      </p>
                      <p className="font-inter text-[12px]" style={{ color: MUTED, marginTop: 4 }}>
                        Calo
                      </p>
                    </div>
                  </NeuCard>
                </div>
                <div style={{ flex: 5 }} className="min-w-0">
                  <MacroRow label="Chất béo" value={`${totalFat.toFixed(0)}g`} gradient={YELLOW_GRADIENT} icon="water_drop_rounded" />
                  <MacroRow label="Tinh bột" value={`${totalCarbs.toFixed(0)}g`} gradient={GREEN_GRADIENT} icon="grain_rounded" />
                  <MacroRow label="Protein" value={`${totalProtein.toFixed(0)}g`} gradient={YELLOW_GRADIENT} icon="fitness_center_rounded" />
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
            <h2 className="font-inter text-[16px] font-bold" style={{ color: INK }}>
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
              <Icon name="add_rounded" size={20} color={INK} />
              <span className="ml-1.5 font-inter text-[14px] font-semibold" style={{ color: INK }}>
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
  })();

  return (
    <DesktopFrame navIndex={2}>
      {isDesktop ? (
        <div className="mx-auto flex h-dvh w-full" style={{ maxWidth: 1100, padding: "32px 32px 0", gap: 40 }}>
          <div className="shrink-0" style={{ width: 380 }}>
            {headerPhoto(380)}
          </div>
          <div className="min-w-0 flex-1 overflow-y-auto" style={{ paddingBottom: 32 }}>
            {body}
          </div>
        </div>
      ) : (
        <div
          className="min-h-dvh bg-white"
          style={{
            padding: "20px 20px 32px",
            paddingTop: "calc(20px + env(safe-area-inset-top))",
            paddingBottom: "calc(32px + env(safe-area-inset-bottom))",
          }}
        >
          {headerPhoto(160)}
          <div style={{ height: 20 }} />
          {body}
        </div>
      )}
    </DesktopFrame>
  );
}

const formatDmy = (d: Date) =>
  `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;

// ─── Widget con ──────────────────────────────────────────────────────────────

/** Nhãn nút 1 dòng: tự thu nhỏ thay vì xuống dòng. */
function ButtonLabel({ children }: { children: React.ReactNode }) {
  return <span className="min-w-0 truncate whitespace-nowrap font-baloo text-[16px] font-bold">{children}</span>;
}

function Label({ children }: { children: React.ReactNode }) {
  return (
    <span className="block font-inter text-[12px] font-semibold" style={{ color: "#4B5563" }}>
      {children}
    </span>
  );
}

function NoteInput({
  note,
  onNote,
  onAnalyze,
  onRetake,
}: {
  note: string;
  onNote: (v: string) => void;
  onAnalyze: () => void;
  onRetake: () => void;
}) {
  const noteLines = 3;
  const shellHeight = 14 * 1.3 * noteLines + 28;
  return (
    <div>
      <style>{".snaf-note::placeholder{color:#B8BEC8;opacity:1}"}</style>
      <Label>Ghi chú cho AI (không bắt buộc)</Label>
      <div style={{ height: 8 }} />
      <NeuInsetShell main height={shellHeight} radius={20} padding="14px 16px">
        <textarea
          value={note}
          onChange={(e) => onNote(e.target.value)}
          onKeyDown={(e) => {
            // textInputAction: done → Enter gửi phân tích (Shift+Enter xuống dòng).
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              onAnalyze();
            }
          }}
          rows={noteLines}
          maxLength={MAX_NOTE_LENGTH}
          aria-label="Ghi chú cho AI"
          placeholder="VD: tô đặc biệt thêm bò viên, ăn một nửa, trà sữa 50% đường..."
          className="snaf-note block h-full w-full resize-none bg-transparent font-inter text-[14px] outline-none"
          style={{ lineHeight: 1.3, color: INK, caretColor: "#7B5EA7" }}
        />
      </NeuInsetShell>
      <div className="flex items-start" style={{ gap: 12, marginTop: 8 }}>
        <p className="min-w-0 flex-1 font-inter text-[12px]" style={{ color: MUTED }}>
          Ghi thêm những gì ảnh không thể hiện: khẩu phần, cách chế biến, lượng đường, nguyên liệu bị che...
        </p>
        <span className="font-inter text-[11px]" style={{ color: MUTED }}>
          {Array.from(note).length}/{MAX_NOTE_LENGTH}
        </span>
      </div>
      <div className="flex" style={{ gap: 12, marginTop: 22 }}>
        <div className="min-w-0" style={{ flex: 2 }}>
          <NeuButton tone="secondaryButton" height={52} onClick={onRetake}>
            <ButtonLabel>Chụp lại</ButtonLabel>
          </NeuButton>
        </div>
        <div className="min-w-0" style={{ flex: 3 }}>
          <NeuButton tone="violetPink" height={52} onClick={onAnalyze}>
            <ButtonLabel>Phân tích</ButtonLabel>
          </NeuButton>
        </div>
      </div>
    </div>
  );
}

function Analyzing() {
  return (
    <div className="flex flex-col items-center" style={{ padding: "40px 0" }} role="status" aria-live="polite">
      <div className="flex items-center justify-center rounded-full" style={{ width: 72, height: 72, background: PURPLE_GRADIENT }}>
        <Ring size={32} color="#fff" stroke={3} />
      </div>
      <p className="font-inter text-[15px] font-semibold" style={{ color: INK, marginTop: 18 }}>
        AI đang phân tích món ăn...
      </p>
      <p className="font-inter text-[13px]" style={{ color: MUTED, marginTop: 6 }}>
        Việc này có thể mất 5-15 giây.
      </p>
    </div>
  );
}

function MacroRow({ label, value, gradient, icon }: { label: string; value: string; gradient: string; icon: "water_drop_rounded" | "grain_rounded" | "fitness_center_rounded" }) {
  return (
    <div className="flex items-center" style={{ paddingBottom: 10 }}>
      <div className="flex shrink-0 items-center justify-center rounded-full" style={{ width: 32, height: 32, background: gradient }}>
        <Icon name={icon} size={16} color="#fff" />
      </div>
      <div className="ml-2 min-w-0">
        <p className="font-inter text-[14px] font-bold" style={{ color: INK }}>
          {value}
        </p>
        <p className="font-inter text-[11px]" style={{ color: MUTED }}>
          {label}
        </p>
      </div>
    </div>
  );
}

function ItemRow({ item, onEdit, onRemove }: { item: EditableItem; onEdit: () => void; onRemove: () => void }) {
  const qtyStr = item.quantity != null ? `${fmtNum(item.quantity)}${item.unit != null ? ` ${item.unit}` : ""}` : (item.unit ?? "");
  return (
    <NeuCard listItem>
      <div className="flex items-center">
        <button type="button" onClick={onEdit} aria-label={`Sửa món ${item.name}`} className="min-w-0 flex-1 cursor-pointer text-left">
          <p className="font-inter text-[14px] font-semibold" style={{ color: INK }}>
            {item.name}
          </p>
          <p className="font-inter text-[12px]" style={{ color: MUTED, marginTop: 2 }}>
            {[qtyStr, `${item.calories.toFixed(0)} kcal`].filter(Boolean).join(" · ")}
          </p>
        </button>
        <NeuIconButton label={`Xoá món ${item.name}`} tone="errorSoft" size={38} onClick={onRemove}>
          <Icon name="delete_outline_rounded" size={18} color="#B91C1C" />
        </NeuIconButton>
      </div>
    </NeuCard>
  );
}

// ─── Bottom sheet chỉnh sửa 1 món (cục bộ, không gọi API) ───────────────────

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

function LocalMealItemSheet({ existing, onSubmit }: { existing?: EditableItem; onSubmit: (v: MealItemInput) => void }) {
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

  const textStyle = { fontSize: 14, color: INK };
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
        background: "#FFFFFF",
        borderRadius: "28px 28px 0 0",
        padding: "12px 20px calc(24px + env(safe-area-inset-bottom))",
      }}
    >
      <style>{".snaf-item-form .neu-input::placeholder{color:#B8BEC8}"}</style>
      <SheetHandle className="mb-4" />
      <h2 className="font-baloo text-[18px] font-bold" style={{ color: INK }}>
        {isEdit ? "Sửa món" : "Thêm món"}
      </h2>
      <div style={{ height: 16 }} />
      <Label>Tên món</Label>
      <div style={{ height: 6 }} />
      <NeuTextField hint="Phở bò" label="Tên món" main value={v.name} onChange={set("name")} error={errors.name} enterKeyHint="next" style={textStyle} />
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
