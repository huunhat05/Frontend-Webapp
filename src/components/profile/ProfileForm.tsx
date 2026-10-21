"use client";

// Form hồ sơ sức khỏe dùng chung cho 2 chế độ (port profile_form_screen.dart):
// - setup: bắt buộc sau onboarding khi hồ sơ chưa `completed` (không back).
// - edit: mở từ tab Hồ sơ, điền sẵn dữ liệu hiện có.

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/components/Toast";
import { NeuButton, NeuCard, NeuChip, NeuFieldError, NeuTapField, NeuTextField, Spinner } from "@/components/neu";
import { ApiError } from "@/lib/api/client";
import { profileApi } from "@/lib/api/endpoints";
import {
  ACTIVITY_LABEL,
  ACTIVITY_LEVELS,
  GENDER_LABEL,
  GENDERS,
  GOAL_LABEL,
  GOALS,
  type ActivityLevel,
  type Gender,
  type Goal,
  type HealthProfile,
  type NutritionTargets,
} from "@/lib/api/models";
import { formatApiDate, parseApiDate } from "@/lib/format";
import { NeuTones } from "@/lib/neu";
import { invalidateNutrition, qk, queryClient, useProfile } from "@/lib/query";
import { Routes } from "@/lib/routes";
import { goBack } from "@/components/pro/ScreenAppBar";
import { PlainPage } from "./PlainPage";
import { showDobPicker } from "./DobPickerDialog";

export type ProfileFormMode = "setup" | "edit";

/** Bề ngang vùng nội dung từ đó form chia 2 cột (kWideContentWidth). */
const WIDE_CONTENT_WIDTH = 760;

const INK = "#1F2937";
const pad = (n: number) => String(n).padStart(2, "0");
const fmtDmy = (d: Date) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
const fmtNum = (v: number) => (Number.isInteger(v) ? v.toFixed(0) : String(v));
const parseNum = (s: string) => {
  const t = s.trim().replace(",", ".");
  return t !== "" && /^[+-]?(\d+\.?\d*|\.\d+)$/.test(t) ? Number(t) : NaN;
};

function validateDobAge(dob: Date): string | null {
  const now = new Date();
  let age = now.getFullYear() - dob.getFullYear();
  if (now.getMonth() < dob.getMonth() || (now.getMonth() === dob.getMonth() && now.getDate() < dob.getDate())) age--;
  return age < 13 || age > 100 ? "Tuổi phải từ 13 đến 100" : null;
}

function heightError(v: string) {
  const text = v.trim();
  if (!text) return "Bắt buộc";
  const n = parseNum(text);
  if (Number.isNaN(n)) return "Không hợp lệ";
  return n < 100 || n > 250 ? "Từ 100 đến 250 cm" : null;
}
function weightError(v: string) {
  const text = v.trim();
  if (!text) return "Bắt buộc";
  const n = parseNum(text);
  if (Number.isNaN(n)) return "Không hợp lệ";
  return n < 30 || n > 300 ? "Từ 30 đến 300 kg" : null;
}
function targetWeightError(v: string) {
  const text = v.trim();
  if (!text) return null;
  const n = parseNum(text);
  if (Number.isNaN(n)) return "Không hợp lệ";
  return n < 30 || n > 300 ? "Từ 30 đến 300 kg" : null;
}

export function ProfileForm({ mode }: { mode: ProfileFormMode }) {
  const { data, isPending } = useProfile();
  const isSetup = mode === "setup";
  return (
    <PlainPage title={isSetup ? "Hoàn thiện hồ sơ" : "Chỉnh sửa hồ sơ"} showBack={!isSetup}>
      {(width) =>
        isPending && !data ? (
          <div className="flex justify-center" style={{ paddingTop: 80 }}>
            <Spinner size={36} color="#4F46E5" stroke={4} />
          </div>
        ) : (
          <ProfileFormBody mode={mode} profile={data ?? null} width={width} />
        )
      }
    </PlainPage>
  );
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-2 font-inter text-[13px] font-semibold" style={{ color: "#4B5563" }}>
      {children}
    </div>
  );
}

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="flex min-w-0 flex-col">
    <FieldLabel>{label}</FieldLabel>
    {children}
  </div>
);

const inputStyle: React.CSSProperties = { fontSize: 14, color: INK };

function ProfileFormBody({ mode, profile, width }: { mode: ProfileFormMode; profile: HealthProfile | null; width: number }) {
  const router = useRouter();
  const isSetup = mode === "setup";
  const wide = width >= WIDE_CONTENT_WIDTH;

  const [fullName, setFullName] = useState(profile?.fullName ?? "");
  const [height, setHeight] = useState(profile?.heightCm != null ? fmtNum(profile.heightCm) : "");
  const [weight, setWeight] = useState(profile?.weightKg != null ? fmtNum(profile.weightKg) : "");
  const [targetWeight, setTargetWeight] = useState(profile?.targetWeightKg != null ? fmtNum(profile.targetWeightKg) : "");
  const [dob, setDob] = useState<Date | null>(profile?.dob ? parseApiDate(profile.dob) : null);
  const [gender, setGender] = useState<Gender | null>(profile?.gender ?? null);
  const [activity, setActivity] = useState<ActivityLevel | null>(profile?.activityLevel ?? null);
  const [goal, setGoal] = useState<Goal | null>(profile?.goal ?? null);

  const [errors, setErrors] = useState<{
    name?: string | null;
    height?: string | null;
    weight?: string | null;
    target?: string | null;
    dob?: string | null;
    gender?: string | null;
    activity?: string | null;
    goal?: string | null;
  }>({});
  const [saving, setSaving] = useState(false);
  const [savedTargets, setSavedTargets] = useState<NutritionTargets | null>(null);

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

  async function submit() {
    if (saving) return;
    const trimmedName = fullName.trim();
    const next = {
      name: trimmedName.length > 100 ? "Tối đa 100 ký tự" : null,
      height: heightError(height),
      weight: weightError(weight),
      target: targetWeightError(targetWeight),
      dob: dob == null ? "Vui lòng chọn ngày sinh" : validateDobAge(dob),
      gender: gender == null ? "Vui lòng chọn giới tính" : null,
      activity: activity == null ? "Vui lòng chọn mức vận động" : null,
      goal: goal == null ? "Vui lòng chọn mục tiêu" : null,
    };
    setErrors(next);
    if (Object.values(next).some(Boolean) || !dob || !gender || !activity || !goal) return;

    setSaving(true);
    try {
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
      queryClient.setQueryData(qk.profile, updated);
      // Mục tiêu dinh dưỡng đổi → làm mới trang chủ + nhật ký.
      invalidateNutrition();
      setSavedTargets(updated.targets);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.friendlyMessage : "Có lỗi xảy ra, vui lòng thử lại.");
    } finally {
      setSaving(false);
    }
  }

  if (savedTargets) {
    return (
      <div className="mx-auto" style={{ maxWidth: 560 }}>
        <ResultView
          targets={savedTargets}
          mode={mode}
          onContinue={() => {
            if (isSetup) router.replace(Routes.mainHome);
            else goBack(router, Routes.mainProfile);
          }}
        />
      </div>
    );
  }

  const intro = (
    <p className="font-inter text-[13px] leading-[1.5]" style={{ color: "#6B7280" }}>
      Nhập thông tin sức khỏe để Snaf tính mục tiêu dinh dưỡng phù hợp cho bạn.
    </p>
  );

  const nameField = (
    <Field label="Họ và tên">
      <NeuTextField
        className="pf-input"
        hint="Nguyễn Văn A"
        main
        value={fullName}
        error={errors.name}
        onChange={(e) => setFullName(e.target.value)}
        autoComplete="name"
        enterKeyHint="next"
        style={inputStyle}
      />
    </Field>
  );

  const dobField = (
    <Field label="Ngày sinh">
      <NeuTapField
        label="Ngày sinh"
        text={dob ? fmtDmy(dob) : "Chọn ngày sinh"}
        isPlaceholder={!dob}
        onClick={pickDob}
        main
        error={errors.dob}
        textStyle={{ fontSize: 14, color: INK }}
        hintStyle={{ fontSize: 14, color: "#B8BEC8" }}
      />
    </Field>
  );

  const genderField = (
    <Field label="Giới tính">
      <ChoiceChips<Gender>
        label="Giới tính"
        values={GENDERS}
        text={(g) => GENDER_LABEL[g]}
        selected={gender}
        error={errors.gender}
        expand={wide}
        onChange={(g) => {
          setGender(g);
          setErrors((e) => ({ ...e, gender: null }));
        }}
      />
    </Field>
  );

  const heightField = (
    <Field label="Chiều cao (cm)">
      <NeuTextField
        className="pf-input"
        hint="170"
        label="Chiều cao (cm)"
        main
        value={height}
        error={errors.height}
        onChange={(e) => setHeight(e.target.value)}
        inputMode="decimal"
        enterKeyHint="next"
        style={inputStyle}
      />
    </Field>
  );

  const weightField = (
    <Field label="Cân nặng (kg)">
      <NeuTextField
        className="pf-input"
        hint="65.5"
        label="Cân nặng (kg)"
        main
        value={weight}
        error={errors.weight}
        onChange={(e) => setWeight(e.target.value)}
        inputMode="decimal"
        enterKeyHint="next"
        style={inputStyle}
      />
    </Field>
  );

  const heightWeight = (
    <div className="flex items-start" style={{ gap: 12 }}>
      <div className="min-w-0 flex-1">{heightField}</div>
      <div className="min-w-0 flex-1">{weightField}</div>
    </div>
  );

  const activityField = (
    <Field label="Mức vận động">
      <ChoiceChips<ActivityLevel>
        label="Mức vận động"
        values={ACTIVITY_LEVELS}
        text={(a) => ACTIVITY_LABEL[a]}
        selected={activity}
        error={errors.activity}
        expand={wide}
        onChange={(a) => {
          setActivity(a);
          setErrors((e) => ({ ...e, activity: null }));
        }}
      />
    </Field>
  );

  const goalField = (
    <Field label="Mục tiêu">
      <ChoiceChips<Goal>
        label="Mục tiêu"
        values={GOALS}
        text={(g) => GOAL_LABEL[g]}
        selected={goal}
        error={errors.goal}
        expand={wide}
        onChange={(g) => {
          setGoal(g);
          setErrors((e) => ({ ...e, goal: null }));
        }}
      />
    </Field>
  );

  const targetField = (
    <Field label="Cân nặng mục tiêu (kg) — không bắt buộc">
      <NeuTextField
        className="pf-input"
        hint="60"
        label="Cân nặng mục tiêu (kg)"
        main
        value={targetWeight}
        error={errors.target}
        onChange={(e) => setTargetWeight(e.target.value)}
        inputMode="decimal"
        enterKeyHint="done"
        style={inputStyle}
      />
    </Field>
  );

  const submitBtn = (
    <NeuButton onClick={submit} loading={saving} tone="violetPink" height={54} width={wide ? 240 : "100%"}>
      <span className="font-baloo text-[16px] font-bold">Lưu hồ sơ</span>
    </NeuButton>
  );

  // Placeholder của ô nhập form hồ sơ nhạt hơn mặc định (B8BEC8).
  const css = <style>{".pf-input .neu-input::placeholder{color:#B8BEC8}"}</style>;

  if (wide) {
    const pair = (left: React.ReactNode, right: React.ReactNode) => (
      <div className="flex items-start" style={{ gap: 28 }}>
        <div className="min-w-0 flex-1">{left}</div>
        <div className="min-w-0 flex-1">{right}</div>
      </div>
    );
    return (
      <div style={{ maxWidth: 920, padding: "8px 32px 40px" }}>
        {css}
        {isSetup && <div className="mb-5">{intro}</div>}
        {pair(nameField, dobField)}
        <div style={{ height: 22 }} />
        {pair(genderField, heightWeight)}
        <div style={{ height: 22 }} />
        {activityField}
        <div style={{ height: 22 }} />
        {pair(goalField, targetField)}
        <div className="flex justify-end" style={{ marginTop: 32 }}>
          {submitBtn}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto" style={{ maxWidth: 560, padding: "8px 20px 32px" }}>
      {css}
      {isSetup && <div className="mb-4">{intro}</div>}
      {nameField}
      <div style={{ height: 18 }} />
      {dobField}
      <div style={{ height: 18 }} />
      {genderField}
      <div style={{ height: 18 }} />
      {heightWeight}
      <div style={{ height: 18 }} />
      {activityField}
      <div style={{ height: 18 }} />
      {goalField}
      <div style={{ height: 18 }} />
      {targetField}
      <div style={{ height: 28 }} />
      {submitBtn}
    </div>
  );
}

function ChoiceChips<T extends string>({
  label,
  values,
  text,
  selected,
  onChange,
  error,
  expand,
}: {
  label: string;
  values: readonly T[];
  text: (v: T) => string;
  selected: T | null;
  onChange: (v: T) => void;
  error?: string | null;
  /** PC: các lựa chọn chia đều trên MỘT hàng (như segmented) thay vì xếp chồng. */
  expand: boolean;
}) {
  const chip = (v: T) => {
    const isSel = v === selected;
    return (
      <NeuChip
        key={v}
        selected={isSel}
        onClick={() => onChange(v)}
        label={text(v)}
        height={expand ? 46 : undefined}
        padding={expand ? "0 8px" : "10px 16px"}
        className={expand ? "min-w-0 flex-1" : "w-full"}
        // Flutter: NeuChip bọc Align → trong Wrap giãn hết chiều ngang, mỗi lựa chọn một hàng.
        width="100%"
      >
        <span
          className="truncate font-inter text-[13px] font-semibold"
          style={{ color: isSel ? NeuTones.violet.onColor : "#374151", whiteSpace: "nowrap" }}
        >
          {text(v)}
        </span>
      </NeuChip>
    );
  };
  return (
    <div role="group" aria-label={label}>
      {expand ? (
        <div className="flex" style={{ gap: 10 }}>
          {values.map(chip)}
        </div>
      ) : (
        <div className="flex flex-col" style={{ gap: 8 }}>
          {values.map(chip)}
        </div>
      )}
      <NeuFieldError message={error} tailX={16} />
    </div>
  );
}

function ResultView({ targets, mode, onContinue }: { targets: NutritionTargets; mode: ProfileFormMode; onContinue: () => void }) {
  return (
    <div style={{ padding: "8px 20px 32px" }}>
      <h2 className="font-baloo text-[22px] font-bold" style={{ color: INK }}>
        Đã lưu hồ sơ!
      </h2>
      <p className="mt-1.5 font-inter text-[13px]" style={{ color: "#6B7280" }}>
        Đây là mục tiêu dinh dưỡng hàng ngày dành cho bạn.
      </p>
      <NeuCard tone={NeuTones.lavenderCard} padding={20} className="mt-5">
        <div className="flex flex-col items-center">
          <div className="font-baloo text-[36px] font-extrabold" style={{ color: "#5826A8" }}>
            {targets.calories.toFixed(0)}
          </div>
          <div className="font-inter text-[13px]" style={{ color: "#6B7280" }}>
            kcal / ngày
          </div>
          <div className="mt-[18px] flex w-full justify-around">
            <MacroStat label="Protein" value={targets.proteinG} />
            <MacroStat label="Chất béo" value={targets.fatG} />
            <MacroStat label="Tinh bột" value={targets.carbsG} />
          </div>
        </div>
      </NeuCard>
      <div style={{ marginTop: 28 }}>
        <NeuButton onClick={onContinue} tone="violetPink" height={54}>
          <span className="font-baloo text-[16px] font-bold">{mode === "setup" ? "Vào trang chủ" : "Xong"}</span>
        </NeuButton>
      </div>
    </div>
  );
}

function MacroStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col items-center">
      <span className="font-inter text-[16px] font-bold" style={{ color: INK }}>
        {value.toFixed(0)}g
      </span>
      <span className="mt-0.5 font-inter text-[11px]" style={{ color: "#6B7280" }}>
        {label}
      </span>
    </div>
  );
}
