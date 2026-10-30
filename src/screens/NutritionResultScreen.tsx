"use client";

// Port nutrition_result_screen.dart: nhập ghi chú → AI phân tích ảnh → sửa
// món / loại bữa / ngày → chấm điểm lại (debounce) → lưu bữa ăn.
// Ảnh lấy từ useCapture (camera đặt vào); không có ảnh (vd tải lại trang) →
// quay lại camera.

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { NeuButton, NeuCard, NeuChip, NeuIconButton, NeuInsetShell, NeuSurface, NeuTextField } from "@/components/neu";
import { Icon, type IconName } from "@/components/icons/Icon";
import { DesktopFrame } from "@/components/nav/MainShell";
import { toast } from "@/components/Toast";
import { recordMealSaved } from "@/lib/reviewPrompt";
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
import { invalidateNutrition } from "@/lib/query";
import { parseApiDate, formatApiDate } from "@/lib/format";
import { NeuDepth, NeuTones } from "@/lib/neu";
import { Routes } from "@/lib/routes";
import { canGoBack } from "@/lib/navHistory";
import { useMealSave } from "@/lib/mealSave";
import { useBreakpoint } from "@/lib/useBreakpoint";
import { useAnalysis } from "@/stores/analysis";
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
  const capBlob = useCapture((s) => s.blob);
  const capUrl = useCapture((s) => s.url);
  const job = useAnalysis((s) => s.job);
  // Ảnh mới chụp (capture) ưu tiên; không có thì là ảnh của job phân tích nền
  // (user quay lại màn này từ pill / sau khi rời màn lúc đang phân tích).
  const usingJob = !capBlob && job != null;
  const blob = capBlob ?? job?.blob ?? null;
  const url = capUrl ?? job?.url ?? null;
  const status: Status = usingJob ? job.status : "input";
  const error = usingJob ? job.error : null;

  const [note, setNote] = useState("");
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
  const mealSave = useMealSave();
  const dateInput = useRef<HTMLInputElement>(null);
  const paywallShownFor = useRef<number | null>(null);

  // Kết quả job mới về → nạp vào state chỉnh sửa (một lần cho mỗi job).
  const [appliedJob, setAppliedJob] = useState<number | null>(null);
  if (usingJob && job.status === "success" && job.result && appliedJob !== job.id) {
    const r = job.result;
    setAppliedJob(job.id);
    setDescription(r.description);
    setImageKey(r.imageKey);
    setItems(r.items.map(fromAnalysis));
    setFlags(r.flags);
    setComment(r.comment);
    setScore(r.score);
    setAiQuality(r.quality);
    setMealType(r.mealType ?? job.mealType);
  }

  // Đang xem kết quả trên màn này → pill nền thôi nhắc; hết lượt → mở paywall.
  useEffect(() => {
    if (!usingJob || job.status === "analyzing") return;
    useAnalysis.getState().markSeen();
    if (job.error?.code === "ai_daily_limit_exceeded" && paywallShownFor.current !== job.id) {
      paywallShownFor.current = job.id;
      showPaywall("photoLimit", router.push);
    }
  }, [usingJob, job, router]);

  useEffect(() => () => scoreRunner.dispose(), [scoreRunner]);

  // Không có ảnh (tải lại trang...) → quay lại camera.
  useEffect(() => {
    if (!blob && !saved.current) router.replace(Routes.mainCamera);
  }, [blob, router]);

  // Lưu xong → rời màn → thu hồi ảnh (của capture và job nền).
  useEffect(
    () => () => {
      if (!saved.current) return;
      useCapture.getState().clearCapture();
      useAnalysis.getState().clear();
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

  /** Bắt đầu phân tích nền (hoặc chạy lại job lỗi với cùng ảnh + ghi chú). */
  const analyze = () => {
    (document.activeElement as HTMLElement | null)?.blur();
    if (usingJob) {
      useAnalysis.getState().start({ blob: job.blob, url: job.url, note: job.note, mealType: job.mealType });
    } else if (blob && url) {
      useAnalysis.getState().start({ blob, url, note, mealType });
    }
  };

  const retake = () => {
    if (usingJob) useAnalysis.getState().clear();
    if (canGoBack()) router.back();
    else router.replace(Routes.mainCamera);
  };

  /** Rời màn khi đang phân tích — job vẫn chạy, pill báo khi xong. */
  const leaveWhileAnalyzing = () => router.push(Routes.mainHome);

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
    if (saving || saved.current || items.length === 0) return;
    setSaving(true);
    try {
      const input = {
        date,
        mealType,
        items: items.map(toInput),
        source: "AI",
        imageKey: imageKey ?? undefined,
        flags,
        aiQuality: aiQuality ?? undefined,
      };
      await mealSave({ ...input, date: formatApiDate(date) }, (idempotencyKey) =>
        nutritionApi.addMealItems({ ...input, idempotencyKey }),
      );
      invalidateNutrition(date);
      toast.success("Đã lưu bữa ăn");
      recordMealSaved();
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

  // Màn xác nhận ảnh + kết quả không thành (chưa có món để sửa) dùng bố cục ảnh lớn.
  const reviewing = status !== "success";

  const heroBadge: HeroBadge | null =
    status === "noFood"
      ? { text: "Không thấy món ăn", icon: "no_food_rounded", color: "#92400E", bg: "#FEF3C7" }
      : status === "error"
        ? { text: "Chưa phân tích được", icon: "error_outline_rounded", color: "#991B1B", bg: "#FEE2E2" }
        : null;

  const body = (() => {
    switch (status) {
      case "input":
        return (
          <>
            <NoteInput note={note} onNote={setNote} onAnalyze={analyze} />
            {isDesktop && (
              <div style={{ marginTop: 22 }}>
                <ReviewActions onAnalyze={analyze} onRetake={retake} />
              </div>
            )}
          </>
        );
      case "analyzing":
        return <Analyzing onLeave={leaveWhileAnalyzing} />;
      case "error": {
        const limit = error?.code === "ai_daily_limit_exceeded";
        const offline = error?.code === "network_error" || error?.code === "network_timeout";
        return (
          <OutcomeCard
            tone="error"
            icon={limit ? "hourglass_bottom_rounded" : offline ? "cloud_off_rounded" : "error_outline_rounded"}
            title={limit ? "Hết lượt phân tích hôm nay" : offline ? "Mất kết nối" : "Phân tích chưa thành công"}
            message={error ? friendlyErrorMessage(error) : "Có lỗi xảy ra, vui lòng thử lại."}
            primary={
              limit
                ? { label: "Nâng cấp Pro", icon: "workspace_premium_rounded", onClick: () => showPaywall("photoLimit", router.push) }
                : { label: "Thử lại", icon: "refresh_rounded", onClick: analyze }
            }
            secondary={{ label: "Chụp lại", icon: "photo_camera_rounded", onClick: retake }}
          />
        );
      }
      case "noFood":
        return (
          <OutcomeCard
            tone="warn"
            icon="no_food_rounded"
            title="Không thấy món ăn trong ảnh"
            message="AI chưa nhận ra đồ ăn hay thức uống nào. Hãy chụp lại, hoặc thêm ghi chú mô tả món rồi thử lại."
            aiSaw={job?.result?.description || null}
            tips
            primary={{ label: "Chụp lại", icon: "photo_camera_rounded", onClick: retake }}
            secondary={{
              label: "Thêm ghi chú & thử lại",
              icon: "edit_note_rounded",
              onClick: () => {
                useAnalysis.getState().restoreToCapture();
                // Ô ghi chú render ở lượt sau → focus (cuộn tới + mở bàn phím).
                requestAnimationFrame(() => document.getElementById("snaf-note")?.focus());
              },
            }}
          />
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
            {reviewing ? <PhotoHero url={url} analyzing={status === "analyzing"} aspect="1 / 1" badge={heroBadge} /> : headerPhoto(380)}
          </div>
          <div className="min-w-0 flex-1 overflow-y-auto" style={{ paddingBottom: 32 }}>
            {body}
          </div>
        </div>
      ) : reviewing ? (
        <div
          className="min-h-dvh"
          style={{
            background: "linear-gradient(to bottom, #F6F1FD 0%, #FFFFFF 46%)",
            padding: "0 20px",
            paddingTop: "calc(14px + env(safe-area-inset-top))",
            paddingBottom:
              status === "input" ? "calc(108px + env(safe-area-inset-bottom))" : "calc(28px + env(safe-area-inset-bottom))",
          }}
        >
          <ReviewHeader
            onBack={status === "analyzing" ? leaveWhileAnalyzing : retake}
            title={status === "input" || status === "analyzing" ? "Xác nhận ảnh" : "Kết quả phân tích"}
            subtitle={
              status === "input" || status === "analyzing"
                ? "Kiểm tra ảnh rõ món ăn rồi bấm Phân tích"
                : status === "noFood"
                  ? "AI chưa tìm thấy món ăn"
                  : "Có lỗi khi phân tích ảnh"
            }
          />
          <div className="mx-auto" style={{ maxWidth: 440, marginTop: 16 }}>
            <PhotoHero url={url} analyzing={status === "analyzing"} aspect="16 / 11" badge={heroBadge} />
            <div style={{ height: 18 }} />
            {body}
          </div>
          {status === "input" && (
            <div
              className="fixed inset-x-0 bottom-0 z-30"
              style={{
                padding: "14px 20px",
                paddingBottom: "calc(14px + env(safe-area-inset-bottom))",
                background: "linear-gradient(to bottom, rgba(255,255,255,0) 0%, rgba(255,255,255,0.94) 30%, #FFFFFF 100%)",
              }}
            >
              <div className="mx-auto" style={{ maxWidth: 440 }}>
                <ReviewActions onAnalyze={analyze} onRetake={retake} />
              </div>
            </div>
          )}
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

/** Gợi ý chạm nhanh cho ghi chú — chạm lần nữa để bỏ. */
const NOTE_HINTS = ["Ăn một nửa", "Phần lớn", "Ít đường", "Không đường", "Chiên/rán", "Thêm trứng"];

function noteParts(note: string) {
  return note
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
}

function toggleHint(note: string, hint: string): string {
  const parts = noteParts(note);
  const i = parts.findIndex((p) => p.toLowerCase() === hint.toLowerCase());
  if (i >= 0) parts.splice(i, 1);
  else parts.push(hint);
  return parts.join(", ").slice(0, MAX_NOTE_LENGTH);
}

/** Header màn xác nhận ảnh (mobile): nút lùi = chụp lại. */
function ReviewHeader({ onBack, title, subtitle }: { onBack: () => void; title: string; subtitle: string }) {
  return (
    <div className="flex items-center" style={{ gap: 12 }}>
      <NeuIconButton size={44} label="Quay lại" onClick={onBack}>
        <Icon name="arrow_back_rounded" size={22} color={INK} />
      </NeuIconButton>
      <div className="min-w-0 flex-1">
        <h1 className="font-baloo text-[20px] font-bold leading-tight" style={{ color: INK }}>
          {title}
        </h1>
        <p className="font-inter text-[12px]" style={{ color: MUTED }}>
          {subtitle}
        </p>
      </div>
    </div>
  );
}

/** Ảnh lớn có viền gradient; khi phân tích: phủ mờ + vệt quét sáng chạy dọc. */
interface HeroBadge {
  text: string;
  icon: IconName;
  color: string;
  bg: string;
}

function PhotoHero({
  url,
  analyzing,
  aspect,
  badge,
}: {
  url: string;
  analyzing: boolean;
  aspect: string;
  badge?: HeroBadge | null;
}) {
  return (
    <div
      className="relative w-full"
      style={{
        aspectRatio: aspect,
        padding: 3,
        borderRadius: 28,
        background: CARD_GRADIENT,
        boxShadow: "-6px -6px 14px rgba(255,255,255,0.9), 8px 10px 22px rgba(124,58,237,0.18)",
      }}
    >
      <div className="relative h-full w-full overflow-hidden" style={{ borderRadius: 25, background: "#EDE7F6" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt="Ảnh món ăn" className="h-full w-full object-cover" />
        {badge && (
          <span
            className="absolute inline-flex items-center font-inter text-[12px] font-bold"
            style={{
              left: 12,
              top: 12,
              gap: 5,
              padding: "6px 11px",
              borderRadius: 999,
              background: badge.bg,
              color: badge.color,
              boxShadow: "0 2px 8px rgba(0,0,0,0.12)",
            }}
          >
            <Icon name={badge.icon} size={15} color={badge.color} />
            {badge.text}
          </span>
        )}
        {analyzing && (
          <>
            <div className="absolute inset-0" style={{ background: "rgba(43,36,64,0.28)" }} />
            <motion.div
              aria-hidden
              className="absolute inset-x-0"
              style={{
                height: "38%",
                background: "linear-gradient(to bottom, rgba(167,139,250,0) 0%, rgba(196,181,253,0.5) 100%)",
                borderBottom: "2px solid rgba(255,255,255,0.95)",
                boxShadow: "0 10px 18px -6px rgba(196,181,253,0.9)",
              }}
              initial={{ top: "-38%" }}
              animate={{ top: "100%" }}
              transition={{ duration: 1.8, ease: "easeInOut", repeat: Infinity, repeatDelay: 0.2 }}
            />
            <div className="absolute inset-x-0 bottom-3.5 flex justify-center">
              <span
                className="inline-flex items-center font-inter text-[12.5px] font-semibold"
                style={{ gap: 8, padding: "7px 14px", borderRadius: 999, background: "rgba(255,255,255,0.92)", color: "#5826A8" }}
              >
                <Ring size={14} color="#7C3AED" stroke={2} />
                AI đang phân tích
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function NoteInput({ note, onNote, onAnalyze }: { note: string; onNote: (v: string) => void; onAnalyze: () => void }) {
  const noteLines = 3;
  const shellHeight = 14 * 1.35 * noteLines + 40;
  const picked = new Set(noteParts(note).map((p) => p.toLowerCase()));
  const length = Array.from(note).length;
  return (
    <NeuCard tone={NeuTones.lavenderCard} radius={24} padding="16px 16px 18px">
      <style>{".snaf-note::placeholder{color:#A9A3B8;opacity:1}"}</style>
      <div className="flex items-center" style={{ gap: 10 }}>
        <div className="flex shrink-0 items-center justify-center rounded-full" style={{ width: 34, height: 34, background: PURPLE_GRADIENT }}>
          <Icon name="edit_note_rounded" size={20} color="#fff" />
        </div>
        <label htmlFor="snaf-note" className="min-w-0 flex-1 font-inter text-[15px] font-bold" style={{ color: INK }}>
          Ghi chú cho AI
        </label>
        <span
          className="font-inter text-[11px] font-semibold"
          style={{ color: "#7C6F99", padding: "3px 9px", borderRadius: 999, background: "#E9E1F7" }}
        >
          Không bắt buộc
        </span>
      </div>
      <p className="font-inter text-[12.5px] leading-[1.45]" style={{ color: MUTED, marginTop: 8 }}>
        Ghi những gì ảnh không thể hiện: khẩu phần, cách chế biến, lượng đường, nguyên liệu bị che…
      </p>

      <div className="flex flex-wrap" style={{ gap: 8, marginTop: 12 }} role="group" aria-label="Gợi ý ghi chú">
        {NOTE_HINTS.map((hint) => {
          const on = picked.has(hint.toLowerCase());
          return (
            <NeuChip key={hint} selected={on} padding="7px 12px" onClick={() => onNote(toggleHint(note, hint))} label={hint}>
              <span
                className="inline-flex items-center font-inter text-[12.5px] font-semibold"
                style={{ gap: 4, color: on ? "#3B1F73" : "#4B4560" }}
              >
                <Icon name={on ? "check_rounded" : "add_rounded"} size={14} color={on ? "#5826A8" : "#8B7FA8"} />
                {hint}
              </span>
            </NeuChip>
          );
        })}
      </div>

      <div className="relative" style={{ marginTop: 14 }}>
        <NeuInsetShell main height={shellHeight} radius={18} padding="12px 14px 26px">
          <textarea
            id="snaf-note"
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
            enterKeyHint="go"
            placeholder="VD: tô đặc biệt thêm bò viên, ăn một nửa, trà sữa 50% đường…"
            className="snaf-note block h-full w-full resize-none bg-transparent font-inter text-[14px] outline-none"
            style={{ lineHeight: 1.35, color: INK, caretColor: "#7B5EA7" }}
          />
        </NeuInsetShell>
        <span
          className="pointer-events-none absolute font-inter text-[11px]"
          style={{ right: 14, bottom: 9, color: length >= MAX_NOTE_LENGTH ? "#B91C1C" : "#9A93AB" }}
        >
          {length}/{MAX_NOTE_LENGTH}
        </span>
      </div>
    </NeuCard>
  );
}

interface OutcomeAction {
  label: string;
  icon: IconName;
  onClick: () => void;
}

const PHOTO_TIPS = [
  "Chụp gần, món ăn chiếm phần lớn khung hình",
  "Đủ sáng, tránh ngược sáng và bóng che",
  "Chụp chếch từ trên xuống để thấy rõ cả đĩa",
];

const OUTCOME_ACCENT = {
  warn: { fg: "#B45309", bg: "linear-gradient(to bottom right, #FDE68A, #F59E0B)" },
  error: { fg: "#B91C1C", bg: "linear-gradient(to bottom right, #FCA5A5, #EF4444)" },
};

/** Kết quả không thành (không thấy món / lỗi): lý do + mẹo + hành động tiếp. */
function OutcomeCard({
  tone,
  icon,
  title,
  message,
  aiSaw,
  tips,
  primary,
  secondary,
}: {
  tone: "warn" | "error";
  icon: IconName;
  title: string;
  message: string;
  aiSaw?: string | null;
  tips?: boolean;
  primary: OutcomeAction;
  secondary: OutcomeAction;
}) {
  const accent = OUTCOME_ACCENT[tone];
  return (
    <NeuCard tone={NeuTones.lavenderCard} radius={24} padding="18px">
      <div className="flex items-start" style={{ gap: 12 }} role="status">
        <div className="flex shrink-0 items-center justify-center rounded-full" style={{ width: 44, height: 44, background: accent.bg }}>
          <Icon name={icon} size={24} color="#fff" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-inter text-[16px] font-bold leading-snug" style={{ color: INK }}>
            {title}
          </p>
          <p className="whitespace-pre-line font-inter text-[13px] leading-[1.5]" style={{ color: MUTED, marginTop: 4 }}>
            {message}
          </p>
        </div>
      </div>

      {aiSaw && (
        <div style={{ marginTop: 14, padding: "10px 12px", borderRadius: 14, background: "#FFFFFF", borderLeft: `3px solid ${accent.fg}` }}>
          <p className="font-inter text-[11px] font-bold" style={{ color: accent.fg, letterSpacing: 0.3 }}>
            AI THẤY TRONG ẢNH
          </p>
          <p className="font-inter text-[13px] leading-[1.45]" style={{ color: "#3F3A52", marginTop: 3 }}>
            {aiSaw}
          </p>
        </div>
      )}

      {tips && (
        <div style={{ marginTop: 14 }}>
          <p className="font-inter text-[12px] font-bold" style={{ color: MUTED, letterSpacing: 0.2 }}>
            MẸO CHỤP ĐỂ AI NHẬN RA MÓN
          </p>
          <ul className="flex flex-col" style={{ gap: 8, marginTop: 8 }}>
            {PHOTO_TIPS.map((t) => (
              <li key={t} className="flex items-start" style={{ gap: 8 }}>
                <span className="flex shrink-0" style={{ marginTop: 1 }}>
                  <Icon name="check_circle_rounded" size={17} color="#8B5CF6" />
                </span>
                <span className="font-inter text-[13px] leading-[1.4]" style={{ color: "#3F3A52" }}>
                  {t}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-col" style={{ gap: 10, marginTop: 18 }}>
        <NeuButton tone="violetPink" height={50} onClick={primary.onClick}>
          <span className="inline-flex min-w-0 items-center" style={{ gap: 6 }}>
            <Icon name={primary.icon} size={20} color="#fff" />
            <ButtonLabel>{primary.label}</ButtonLabel>
          </span>
        </NeuButton>
        <NeuButton tone="secondaryButton" height={48} depth={NeuDepth.m} onClick={secondary.onClick}>
          <span className="inline-flex min-w-0 items-center" style={{ gap: 6 }}>
            <Icon name={secondary.icon} size={19} color="#5826A8" />
            <span className="min-w-0 truncate font-baloo text-[15px] font-bold">{secondary.label}</span>
          </span>
        </NeuButton>
      </div>
    </NeuCard>
  );
}

/** Nút Chụp lại + Phân tích. */
function ReviewActions({ onAnalyze, onRetake }: { onAnalyze: () => void; onRetake: () => void }) {
  return (
    <div className="flex" style={{ gap: 12 }}>
      <div className="min-w-0" style={{ flex: 2 }}>
        <NeuButton tone="secondaryButton" height={52} onClick={onRetake}>
          <span className="inline-flex min-w-0 items-center" style={{ gap: 6 }}>
            <Icon name="photo_camera_rounded" size={20} color="#5826A8" />
            <ButtonLabel>Chụp lại</ButtonLabel>
          </span>
        </NeuButton>
      </div>
      <div className="min-w-0" style={{ flex: 3 }}>
        <NeuButton tone="violetPink" height={52} onClick={onAnalyze}>
          <span className="inline-flex min-w-0 items-center" style={{ gap: 6 }}>
            <Icon name="auto_awesome_rounded" size={20} color="#fff" />
            <ButtonLabel>Phân tích</ButtonLabel>
          </span>
        </NeuButton>
      </div>
    </div>
  );
}

const ANALYZE_STEPS = [
  { at: 0, text: "Nhận diện món ăn trong ảnh" },
  { at: 3500, text: "Ước lượng khẩu phần" },
  { at: 7500, text: "Tính calo & chấm điểm bữa ăn" },
];

/** Các bước phân tích — ước theo thời gian (API không báo tiến độ thật). */
function Analyzing({ onLeave }: { onLeave: () => void }) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const t0 = Date.now();
    const id = setInterval(() => setElapsed(Date.now() - t0), 250);
    return () => clearInterval(id);
  }, []);
  const current = ANALYZE_STEPS.reduce((c, step, i) => (elapsed >= step.at ? i : c), 0);
  return (
    <NeuCard tone={NeuTones.lavenderCard} radius={24} padding="18px 18px 16px">
      <div role="status" aria-live="polite">
        <p className="font-inter text-[15px] font-bold" style={{ color: INK }}>
          AI đang phân tích món ăn…
        </p>
        <p className="font-inter text-[12.5px]" style={{ color: MUTED, marginTop: 4 }}>
          Thường mất 5–15 giây.
        </p>
      </div>
      <ol style={{ marginTop: 14 }} className="flex flex-col" aria-hidden>
        {ANALYZE_STEPS.map((step, i) => {
          const done = i < current;
          const active = i === current;
          return (
            <li key={step.text} className="flex items-center" style={{ gap: 12, padding: "7px 0", opacity: done || active ? 1 : 0.45 }}>
              <span
                className="flex shrink-0 items-center justify-center rounded-full"
                style={{ width: 26, height: 26, background: done ? GREEN_GRADIENT : active ? PURPLE_GRADIENT : "#E4DDF0" }}
              >
                {done ? (
                  <Icon name="check_rounded" size={16} color="#fff" />
                ) : active ? (
                  <Ring size={13} color="#fff" stroke={2} />
                ) : (
                  <span className="font-inter text-[11px] font-bold" style={{ color: "#8B7FA8" }}>
                    {i + 1}
                  </span>
                )}
              </span>
              <span className="font-inter text-[14px]" style={{ color: INK, fontWeight: active ? 700 : 500 }}>
                {step.text}
              </span>
            </li>
          );
        })}
      </ol>
      <div className="flex items-start" style={{ gap: 10, marginTop: 12, padding: "10px 12px", borderRadius: 14, background: "#FFFFFF" }}>
        <span className="flex shrink-0" style={{ marginTop: 1 }}>
          <Icon name="info_outline_rounded" size={17} color="#7C3AED" />
        </span>
        <p className="font-inter text-[12.5px] leading-[1.45]" style={{ color: "#4B4560" }}>
          Bạn có thể rời màn này — AI vẫn chạy nền và báo khi xong.
        </p>
      </div>
      <div style={{ marginTop: 14 }}>
        <NeuButton tone="secondaryButton" height={46} depth={NeuDepth.m} onClick={onLeave}>
          <span className="font-baloo text-[15px] font-bold">Về trang chủ</span>
        </NeuButton>
      </div>
    </NeuCard>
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
