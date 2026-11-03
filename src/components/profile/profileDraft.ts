"use client";

// Trạng thái + validate + submit hồ sơ, dùng chung cho wizard (setup) và form sửa (edit).

import { useState } from "react";
import { toast } from "@/components/Toast";
import { errorMessage } from "@/lib/api/client";
import { profileApi } from "@/lib/api/endpoints";
import type { ActivityLevel, Gender, Goal, HealthProfile, NutritionTargets } from "@/lib/api/models";
import { formatApiDate, parseApiDate } from "@/lib/format";
import { invalidateNutrition, setProfileCache } from "@/lib/query";
import { showDobPicker } from "./DobPickerDialog";

export type FieldKey = "name" | "dob" | "gender" | "height" | "weight" | "activity" | "goal" | "target";
export type FieldErrors = Partial<Record<FieldKey, string | null>>;

/** Kết quả lưu: thành công kèm mục tiêu mới, hoặc thất bại (field = trường validate lỗi đầu tiên, nếu có). */
export type SubmitResult = { ok: true; targets: NutritionTargets | null } | { ok: false; field?: FieldKey };

/** Thứ tự các trường (dùng để tìm trường lỗi đầu tiên). */
export const FIELD_ORDER: FieldKey[] = ["name", "dob", "gender", "height", "weight", "activity", "goal", "target"];


const pad = (n: number) => String(n).padStart(2, "0");
export const fmtDmy = (d: Date) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
const fmtNum = (v: number) => (Number.isInteger(v) ? v.toFixed(0) : String(v));
export const parseNum = (s: string) => {
  const t = s.trim().replace(",", ".");
  return t !== "" && /^[+-]?(\d+\.?\d*|\.\d+)$/.test(t) ? Number(t) : NaN;
};

export function validateDobAge(dob: Date): string | null {
  const now = new Date();
  let age = now.getFullYear() - dob.getFullYear();
  if (now.getMonth() < dob.getMonth() || (now.getMonth() === dob.getMonth() && now.getDate() < dob.getDate())) age--;
  return age < 13 || age > 100 ? "Tuổi phải từ 13 đến 100" : null;
}

/** Validate số trong khoảng [min, max]; trường không bắt buộc thì để trống là hợp lệ. */
function rangeError(v: string, o: { min: number; max: number; unit: string; required: boolean }) {
  const text = v.trim();
  if (!text) return o.required ? "Bắt buộc" : null;
  const n = parseNum(text);
  if (Number.isNaN(n)) return "Không hợp lệ";
  return n < o.min || n > o.max ? `Từ ${o.min} đến ${o.max} ${o.unit}` : null;
}
export const heightError = (v: string) => rangeError(v, { min: 100, max: 250, unit: "cm", required: true });
export const weightError = (v: string) => rangeError(v, { min: 30, max: 300, unit: "kg", required: true });
export const targetWeightError = (v: string) => rangeError(v, { min: 30, max: 300, unit: "kg", required: false });

/** Focus trường: data-pf trên vùng bọc, lấy phần tử focus được bên trong. */
export function focusField(key: FieldKey) {
  const root = document.querySelector<HTMLElement>(`[data-pf="${key}"]`);
  if (!root) return;
  const target =
    root.querySelector<HTMLElement>('[role="radio"][tabindex="0"]') ?? root.querySelector<HTMLElement>("input,button");
  target?.focus();
}

export function useProfileDraft(profile: HealthProfile | null) {
  const [fullName, setFullName] = useState(profile?.fullName ?? "");
  const [height, setHeight] = useState(profile?.heightCm != null ? fmtNum(profile.heightCm) : "");
  const [weight, setWeight] = useState(profile?.weightKg != null ? fmtNum(profile.weightKg) : "");
  const [targetWeight, setTargetWeight] = useState(profile?.targetWeightKg != null ? fmtNum(profile.targetWeightKg) : "");
  const [dob, setDob] = useState<Date | null>(profile?.dob ? parseApiDate(profile.dob) : null);
  const [gender, setGender] = useState<Gender | null>(profile?.gender ?? null);
  const [activity, setActivity] = useState<ActivityLevel | null>(profile?.activityLevel ?? null);
  const [goal, setGoal] = useState<Goal | null>(profile?.goal ?? null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);
  const [savedTargets, setSavedTargets] = useState<NutritionTargets | null>(null);

  const clearError = (k: FieldKey) => setErrors((e) => ({ ...e, [k]: null }));

  async function pickDob() {
    const now = new Date();
    const first = new Date(now.getFullYear() - 100, now.getMonth(), now.getDate());
    const last = new Date(now.getFullYear() - 13, now.getMonth(), now.getDate());
    const picked = await showDobPicker({
      initial: dob ?? new Date(now.getFullYear() - 20, now.getMonth(), now.getDate()),
      first,
      last,
    });
    if (picked) {
      setDob(picked);
      setErrors((e) => ({ ...e, dob: validateDobAge(picked) }));
    }
  }

  const allErrors = (): Record<FieldKey, string | null> => ({
    name: fullName.trim().length > 100 ? "Tối đa 100 ký tự" : null,
    height: heightError(height),
    weight: weightError(weight),
    target: targetWeightError(targetWeight),
    dob: dob == null ? "Vui lòng chọn ngày sinh" : validateDobAge(dob),
    gender: gender == null ? "Vui lòng chọn giới tính" : null,
    activity: activity == null ? "Vui lòng chọn mức vận động" : null,
    goal: goal == null ? "Vui lòng chọn mục tiêu" : null,
  });

  /** Validate các trường [keys]; trả về trường lỗi đầu tiên (theo FIELD_ORDER) hoặc null. */
  function validate(keys: FieldKey[]): FieldKey | null {
    const all = allErrors();
    const next: FieldErrors = {};
    for (const k of keys) next[k] = all[k];
    setErrors((e) => ({ ...e, ...next }));
    return FIELD_ORDER.find((k) => keys.includes(k) && all[k]) ?? null;
  }

  /** Lưu hồ sơ. */
  async function submit(): Promise<SubmitResult> {
    if (saving) return { ok: false };
    const bad = validate(FIELD_ORDER);
    if (bad || !dob || !gender || !activity || !goal) return { ok: false, field: bad ?? undefined };

    setSaving(true);
    try {
      const trimmedName = fullName.trim();
      const targetText = targetWeight.trim();
      const updated = await profileApi.update({
        ...(trimmedName ? { fullName: trimmedName } : {}),
        dob: formatApiDate(dob),
        gender,
        heightCm: parseNum(height),
        weightKg: parseNum(weight),
        activityLevel: activity,
        goal,
        targetWeightKg: targetText === "" ? null : parseNum(targetText),
      });
      setProfileCache(updated);
      // Mục tiêu dinh dưỡng đổi → làm mới trang chủ + nhật ký.
      void invalidateNutrition();
      setSavedTargets(updated.targets);
      return { ok: true, targets: updated.targets };
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setSaving(false);
    }
    return { ok: false };
  }

  return {
    fullName,
    setFullName,
    height,
    setHeight,
    weight,
    setWeight,
    targetWeight,
    setTargetWeight,
    dob,
    gender,
    activity,
    goal,
    setGender: (g: Gender) => {
      setGender(g);
      clearError("gender");
    },
    setActivity: (a: ActivityLevel) => {
      setActivity(a);
      clearError("activity");
    },
    setGoal: (g: Goal) => {
      setGoal(g);
      clearError("goal");
    },
    errors,
    saving,
    savedTargets,
    pickDob,
    validate,
    submit,
  };
}

export type ProfileDraft = ReturnType<typeof useProfileDraft>;

/** BMI chỉ để tham khảo; null khi chiều cao/cân nặng chưa hợp lệ. */
export function bmiHint(height: string, weight: string): { value: number; label: string } | null {
  if (heightError(height) || weightError(weight)) return null;
  const h = parseNum(height) / 100;
  const value = parseNum(weight) / (h * h);
  const label = value < 18.5 ? "Thiếu cân" : value < 25 ? "Bình thường" : value < 30 ? "Thừa cân" : "Béo phì";
  return { value, label };
}
