"use client";

// Wizard 4 bước cho chế độ setup (hoàn thiện hồ sơ bắt buộc sau lần đăng nhập đầu).

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Icon, type IconName } from "@/components/icons/Icon";
import { NeuButton, NeuCard } from "@/components/neu";
import { NeuTones } from "@/lib/neu";
import {
  ActivityField,
  BmiHint,
  DobField,
  GenderField,
  GoalField,
  HeightField,
  NameField,
  PROFILE_FORM_CSS,
  TargetField,
  WeightField,
} from "./ProfileFields";
import { focusField, type FieldKey, type ProfileDraft } from "./profileDraft";
import { Colors, Alpha } from "@/lib/colors";

interface StepDef {
  title: string;
  subtitle: string;
  icon: IconName;
  keys: FieldKey[];
}

const STEPS: StepDef[] = [
  { title: "Giới thiệu về bạn", subtitle: "Snaf dùng thông tin này để tính nhu cầu năng lượng chính xác hơn.", icon: "person_outline_rounded", keys: ["name", "dob", "gender"] },
  { title: "Chỉ số cơ thể", subtitle: "Chiều cao và cân nặng hiện tại của bạn.", icon: "monitor_weight_rounded", keys: ["height", "weight"] },
  { title: "Mức vận động", subtitle: "Chọn mức gần đúng nhất với thói quen mỗi tuần của bạn.", icon: "directions_run_rounded", keys: ["activity"] },
  { title: "Mục tiêu", subtitle: "Bạn muốn thay đổi cân nặng như thế nào?", icon: "flag_rounded", keys: ["goal", "target"] },
];

const slide = {
  enter: (dir: number) => ({ opacity: 0, x: 24 * dir }),
  center: { opacity: 1, x: 0 },
  exit: (dir: number) => ({ opacity: 0, x: -24 * dir }),
};

const stepOf = (k: FieldKey) => STEPS.findIndex((s) => s.keys.includes(k));

function StepBody({ index, d }: { index: number; d: ProfileDraft }) {
  switch (index) {
    case 0:
      return (
        <div className="flex flex-col gap-5">
          <NameField d={d} />
          <DobField d={d} />
          <GenderField d={d} />
        </div>
      );
    case 1:
      return (
        <div className="flex flex-col gap-5">
          <div className="grid grid-cols-2 items-start gap-3">
            <HeightField d={d} />
            <WeightField d={d} />
          </div>
          <BmiHint d={d} />
        </div>
      );
    case 2:
      return <ActivityField d={d} />;
    default:
      return (
        <div className="flex flex-col gap-5">
          <GoalField d={d} />
          <TargetField d={d} />
        </div>
      );
  }
}

export function ProfileWizard({ d, wide }: { d: ProfileDraft; wide: boolean }) {
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const mounted = useRef(false);
  const last = step === STEPS.length - 1;
  const def = STEPS[step];

  // Chuyển bước: đưa focus về tiêu đề để trình đọc màn hình đọc bước mới.
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    headingRef.current?.focus({ preventScroll: true });
  }, [step]);

  const focusSoon = (k: FieldKey) => requestAnimationFrame(() => focusField(k));

  async function next() {
    if (d.saving) return;
    const bad = d.validate(def.keys);
    if (bad) {
      focusSoon(bad);
      return;
    }
    if (!last) {
      setDir(1);
      setStep(step + 1);
      return;
    }
    const r = await d.submit();
    if (!r.ok && r.field) {
      const failed = r.field;
      setDir(stepOf(failed) > step ? 1 : -1);
      setStep(stepOf(failed));
      setTimeout(() => focusField(failed), 350);
    }
  }

  function back() {
    if (step === 0 || d.saving) return;
    setDir(-1);
    setStep(step - 1);
  }

  const actions = (
    <div className="flex items-center gap-3">
      {step > 0 && (
        <NeuButton type="button" tone="secondaryButton" height={54} width={wide ? 140 : 112} onClick={back} disabled={d.saving}>
          <span className="font-baloo text-[16px] font-bold">Quay lại</span>
        </NeuButton>
      )}
      <div className="min-w-0 flex-1" style={{ maxWidth: wide ? 260 : undefined, marginLeft: wide ? "auto" : undefined }}>
        <NeuButton type="submit" tone="violetPink" height={54} onClick={next} loading={d.saving}>
          <span className="font-baloo text-[16px] font-bold">{last ? "Hoàn tất" : "Tiếp tục"}</span>
          {!last && <Icon name="arrow_forward_rounded" size={20} />}
        </NeuButton>
      </div>
    </div>
  );

  const header = (
    <div className="mb-6">
      <div className="mb-2 flex items-center justify-between font-inter text-[13px] font-semibold" style={{ color: Colors.profileMuted }}>
        <span>
          Bước {step + 1}/{STEPS.length}
        </span>
        <span aria-hidden="true">{Math.round(((step + 1) / STEPS.length) * 100)}%</span>
      </div>
      <div
        role="progressbar"
        aria-label="Tiến độ hoàn thiện hồ sơ"
        aria-valuemin={1}
        aria-valuemax={STEPS.length}
        aria-valuenow={step + 1}
        aria-valuetext={`Bước ${step + 1}/${STEPS.length}: ${def.title}`}
        className="h-2 w-full overflow-hidden rounded-full"
        style={{ background: Colors.secondaryButton }}
      >
        <div
          className="h-full rounded-full"
          style={{
            width: `${((step + 1) / STEPS.length) * 100}%`,
            background: `linear-gradient(90deg, ${Colors.violetMid}, ${Colors.violetInk})`,
            transition: reduce ? "none" : "width 300ms ease",
          }}
        />
      </div>
      <div className="mt-6 flex items-start gap-3">
        <span
          className="flex shrink-0 items-center justify-center"
          style={{ width: 48, height: 48, borderRadius: 16, background: NeuTones.violet.base, color: Colors.violetDeep }}
        >
          <Icon name={def.icon} size={26} />
        </span>
        <div className="min-w-0">
          <h2
            ref={headingRef}
            tabIndex={-1}
            className="font-baloo text-[22px] font-bold leading-tight outline-none"
            style={{ color: Colors.inkSoft }}
          >
            {def.title}
          </h2>
          <p className="mt-1 font-inter text-[14px] leading-[1.45]" style={{ color: Colors.profileMuted }}>
            {def.subtitle}
          </p>
        </div>
      </div>
    </div>
  );

  const body = (
    <AnimatePresence mode="wait" initial={false} custom={dir}>
      <motion.div
        key={step}
        custom={dir}
        variants={slide}
        initial={reduce ? false : "enter"}
        animate="center"
        exit={reduce ? "center" : "exit"}
        transition={{ duration: reduce ? 0 : 0.125, ease: "easeOut" }}
      >
        <StepBody index={step} d={d} />
      </motion.div>
    </AnimatePresence>
  );

  if (wide) {
    return (
      <form noValidate onSubmit={(e) => e.preventDefault()} className="mx-auto" style={{ maxWidth: 640, padding: "16px 24px 40px" }}>
        <style>{PROFILE_FORM_CSS}</style>
        <NeuCard tone={NeuTones.authWhite} padding={36} className="overflow-hidden" style={{ background: Colors.cardTint }}>
          {header}
          {body}
          <div style={{ marginTop: 32 }}>{actions}</div>
        </NeuCard>
      </form>
    );
  }

  return (
    <form noValidate onSubmit={(e) => e.preventDefault()} className="mx-auto flex flex-col" style={{ maxWidth: 560, minHeight: "100%" }}>
      <style>{PROFILE_FORM_CSS}</style>
      <div className="flex-1 overflow-x-hidden" style={{ padding: "12px 20px 24px" }}>
        {header}
        {body}
      </div>
      <div
        className="sticky bottom-0 z-10"
        style={{ padding: "12px 20px 16px", background: `linear-gradient(to top, ${Colors.white} 78%, ${Alpha.white0})` }}
      >
        {actions}
      </div>
    </form>
  );
}
