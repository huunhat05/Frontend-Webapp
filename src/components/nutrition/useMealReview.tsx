// State + effect + handler của màn kết quả phân tích bữa ăn (ảnh → AI → sửa món → lưu).
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/components/Toast";
import { recordMealSaved } from "@/lib/reviewPrompt";
import { showSheet } from "@/components/overlay/overlay";
import { showPaywall } from "@/components/pro/Paywall";
import { DebouncedRequestRunner } from "./debouncedRequestRunner";
import { ApiError } from "@/lib/api/client";
import { nutritionApi } from "@/lib/api/endpoints";
import type { MealFlag, MealItemInput, MealScore, MealType } from "@/lib/api/models";
import { invalidateNutrition } from "@/lib/query";
import { formatApiDate } from "@/lib/format";
import { Routes } from "@/lib/routes";
import { canGoBack } from "@/lib/navHistory";
import { useMealSave } from "@/lib/mealSave";
import { useAnalysis } from "@/stores/analysis";
import { useCapture } from "@/stores/capture";
import { LocalMealItemSheet } from "./LocalMealItemSheet";
import { defaultMealType, fromAnalysis, toInput, type EditableItem, type Status } from "./mealReviewShared";

export function useMealReview() {
  const router = useRouter();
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
      useAnalysis.getState().start({
        blob: job.blob,
        url: job.url,
        note: job.note,
        mealType: job.mealType,
      });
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
    const result = await showSheet<MealItemInput>(
      (close) => <LocalMealItemSheet existing={existing} onSubmit={close} />,
      { bare: true },
    );
    if (!result) return;
    const edited: EditableItem = {
      id: existing?.id ?? `manual_${nextManualId.current++}`,
      ...result,
    };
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
      void invalidateNutrition(date);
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

  return {
    blob,
    url,
    job,
    usingJob,
    status,
    error,
    note,
    setNote,
    description,
    items,
    flags,
    comment,
    score,
    scoring,
    mealType,
    date,
    setDate,
    saving,
    dateInput,
    minDate,
    maxDate,
    totalCalories,
    totalProtein,
    totalFat,
    totalCarbs,
    analyze,
    retake,
    leaveWhileAnalyzing,
    openItemSheet,
    removeItem,
    changeMealType,
    pickDate,
    save,
  };
}
