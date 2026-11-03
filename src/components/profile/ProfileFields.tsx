"use client";

// Các trường dùng chung giữa wizard (setup) và form sửa (edit).

import { NeuTapField, NeuTextField } from "@/components/neu";
import {
  ACTIVITY_LABEL,
  ACTIVITY_LEVELS,
  GENDER_LABEL,
  GENDERS,
  GOAL_LABEL,
  GOALS,
} from "@/lib/api/models";
import { Icon } from "@/components/icons/Icon";
import { GenderGlyph, OptionGroup } from "./OptionCards";
import { ACTIVITY_META, GOAL_META } from "./profileMeta";
import { bmiHint, fmtDmy, type ProfileDraft } from "./profileDraft";
import { Colors } from "@/lib/colors";

const inputStyle: React.CSSProperties = { fontSize: 15, color: Colors.inkSoft };

export function Field({
  label,
  fieldKey,
  hint,
  children,
}: {
  label: string;
  fieldKey: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col" data-pf={fieldKey}>
      <div className="mb-2 font-inter text-[13px] font-semibold" style={{ color: Colors.gray700 }}>
        {label}
        {hint && (
          <span className="font-normal" style={{ color: Colors.profileMuted }}>
            {" "}
            {hint}
          </span>
        )}
      </div>
      {children}
    </div>
  );
}

function Unit({ children }: { children: string }) {
  return (
    <span className="px-3 font-inter text-[13px] font-semibold" style={{ color: Colors.profileMuted }}>
      {children}
    </span>
  );
}

export const NameField = ({ d }: { d: ProfileDraft }) => (
  <Field label="Họ và tên" fieldKey="name" hint="(không bắt buộc)">
    <NeuTextField
      className="pf-input"
      hint="Nguyễn Văn A"
      label="Họ và tên"
      main
      value={d.fullName}
      error={d.errors.name}
      onChange={(e) => d.setFullName(e.target.value)}
      autoComplete="name"
      enterKeyHint="next"
      style={inputStyle}
    />
  </Field>
);

export const DobField = ({ d }: { d: ProfileDraft }) => (
  <Field label="Ngày sinh" fieldKey="dob">
    <NeuTapField
      label="Ngày sinh"
      text={d.dob ? fmtDmy(d.dob) : "Chọn ngày sinh"}
      isPlaceholder={!d.dob}
      onClick={d.pickDob}
      main
      error={d.errors.dob}
      textStyle={{ fontSize: 15, color: Colors.inkSoft }}
      hintStyle={{ fontSize: 15, color: Colors.ink2 }}
    />
  </Field>
);

export const GenderField = ({ d }: { d: ProfileDraft }) => (
  <Field label="Giới tính" fieldKey="gender">
    <OptionGroup
      fieldKey="gender-group"
      label="Giới tính"
      layout="tiles"
      values={GENDERS}
      selected={d.gender}
      error={d.errors.gender}
      onChange={d.setGender}
      view={(g) => ({ label: GENDER_LABEL[g], icon: <GenderGlyph kind={g} size={24} /> })}
    />
  </Field>
);

export const HeightField = ({ d }: { d: ProfileDraft }) => (
  <Field label="Chiều cao" fieldKey="height">
    <NeuTextField
      className="pf-input"
      hint="170"
      label="Chiều cao (cm)"
      main
      value={d.height}
      error={d.errors.height}
      onChange={(e) => d.setHeight(e.target.value)}
      inputMode="decimal"
      enterKeyHint="next"
      style={inputStyle}
      suffixIcon={<Unit>cm</Unit>}
    />
  </Field>
);

export const WeightField = ({ d }: { d: ProfileDraft }) => (
  <Field label="Cân nặng" fieldKey="weight">
    <NeuTextField
      className="pf-input"
      hint="65.5"
      label="Cân nặng (kg)"
      main
      value={d.weight}
      error={d.errors.weight}
      onChange={(e) => d.setWeight(e.target.value)}
      inputMode="decimal"
      enterKeyHint="next"
      style={inputStyle}
      suffixIcon={<Unit>kg</Unit>}
    />
  </Field>
);

export function BmiHint({ d }: { d: ProfileDraft }) {
  const bmi = bmiHint(d.height, d.weight);
  if (!bmi) return null;
  return (
    <div
      className="flex items-center gap-2 rounded-2xl px-3.5 py-2.5 font-inter text-[13px]"
      style={{ background: Colors.primarySoft, color: "#312E81" }}
      aria-live="polite"
    >
      <Icon name="insights_rounded" size={18} />
      <span>
        BMI ước tính: <b>{bmi.value.toFixed(1)}</b> · {bmi.label}{" "}
        <span style={{ color: "#4B4A7A" }}>(chỉ để tham khảo)</span>
      </span>
    </div>
  );
}

export const ActivityField = ({ d }: { d: ProfileDraft }) => (
  <Field label="Mức vận động" fieldKey="activity">
    <OptionGroup
      fieldKey="activity-group"
      label="Mức vận động"
      layout="list"
      values={ACTIVITY_LEVELS}
      selected={d.activity}
      error={d.errors.activity}
      onChange={d.setActivity}
      view={(a) => ({
        label: ACTIVITY_LABEL[a],
        desc: ACTIVITY_META[a].desc,
        icon: <Icon name={ACTIVITY_META[a].icon} size={22} />,
      })}
    />
  </Field>
);

export const GoalField = ({ d }: { d: ProfileDraft }) => (
  <Field label="Mục tiêu" fieldKey="goal">
    <OptionGroup
      fieldKey="goal-group"
      label="Mục tiêu"
      layout="list"
      values={GOALS}
      selected={d.goal}
      error={d.errors.goal}
      onChange={d.setGoal}
      view={(g) => ({ label: GOAL_LABEL[g], desc: GOAL_META[g].desc, icon: <Icon name={GOAL_META[g].icon} size={22} /> })}
    />
  </Field>
);

export function TargetField({ d, enterKeyHint = "done" }: { d: ProfileDraft; enterKeyHint?: "done" | "next" }) {
  const emphasize = d.goal === "LOSE" || d.goal === "GAIN";
  return (
    <div
      className="rounded-3xl"
      style={emphasize ? { background: Colors.lavenderCard, padding: 14, boxShadow: `inset 0 0 0 1.5px ${Colors.violetPastel}` } : undefined}
    >
      <Field label="Cân nặng mục tiêu" fieldKey="target" hint="(không bắt buộc)">
        <NeuTextField
          className="pf-input"
          hint={emphasize ? (d.goal === "LOSE" ? "Ví dụ 60" : "Ví dụ 70") : "60"}
          label="Cân nặng mục tiêu (kg)"
          main
          value={d.targetWeight}
          error={d.errors.target}
          onChange={(e) => d.setTargetWeight(e.target.value)}
          inputMode="decimal"
          enterKeyHint={enterKeyHint}
          style={inputStyle}
          suffixIcon={<Unit>kg</Unit>}
        />
      </Field>
      {emphasize && (
        <p className="mt-2 font-inter text-[12.5px]" style={{ color: Colors.profileMuted }}>
          Đặt cân nặng bạn muốn đạt được để theo dõi tiến độ dễ hơn.
        </p>
      )}
    </div>
  );
}

/** Placeholder của ô nhập form hồ sơ (đủ tương phản ≥ 4.5:1 trên nền lõm). */
export const PROFILE_FORM_CSS = `.pf-input .neu-input::placeholder{color:${Colors.ink2}}`;
