"use client";

// Form hồ sơ sức khỏe dùng chung cho 2 chế độ (port profile_form_screen.dart):
// - setup: wizard 4 bước, bắt buộc sau onboarding khi hồ sơ chưa `completed` (không back).
// - edit: một trang chia nhóm, mở từ tab Hồ sơ, điền sẵn dữ liệu hiện có.

import { useRouter } from "next/navigation";
import { Icon, type IconName } from "@/components/icons/Icon";
import { NeuButton, NeuCard, Spinner } from "@/components/neu";
import { goBack } from "@/components/pro/ScreenAppBar";
import type { HealthProfile } from "@/lib/api/models";
import { NeuTones } from "@/lib/neu";
import { useProfile } from "@/lib/query";
import { Routes } from "@/lib/routes";
import { PlainPage } from "./PlainPage";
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
import { ProfileResult } from "./ProfileResult";
import { ProfileWizard } from "./ProfileWizard";
import { focusField, useProfileDraft } from "./profileDraft";
import { Colors } from "@/lib/colors";

export type ProfileFormMode = "setup" | "edit";

/** Bề ngang vùng nội dung từ đó form chia 2 cột (kWideContentWidth). */
const WIDE_CONTENT_WIDTH = 760;

export function ProfileForm({ mode }: { mode: ProfileFormMode }) {
  const { data, isPending } = useProfile();
  const isSetup = mode === "setup";
  return (
    <PlainPage title={isSetup ? "Hoàn thiện hồ sơ" : "Chỉnh sửa hồ sơ"} showBack={!isSetup}>
      {(width) =>
        isPending && !data ? (
          <div className="flex justify-center" style={{ paddingTop: 80 }}>
            <Spinner size={36} color={Colors.primary} stroke={4} />
          </div>
        ) : (
          <ProfileFormBody mode={mode} profile={data ?? null} width={width} />
        )
      }
    </PlainPage>
  );
}

function Section({ title, icon, children }: { title: string; icon: IconName; children: React.ReactNode }) {
  return (
    <NeuCard tone={NeuTones.mainWhite} padding={20}>
      <h2 className="mb-4 flex items-center gap-2.5 font-baloo text-[17px] font-bold" style={{ color: Colors.inkSoft }}>
        <span
          className="flex items-center justify-center"
          style={{ width: 34, height: 34, borderRadius: 12, background: NeuTones.violet.base, color: Colors.violetDeep }}
        >
          <Icon name={icon} size={20} />
        </span>
        {title}
      </h2>
      <div className="flex flex-col gap-5">{children}</div>
    </NeuCard>
  );
}

function ProfileFormBody({ mode, profile, width }: { mode: ProfileFormMode; profile: HealthProfile | null; width: number }) {
  const router = useRouter();
  const isSetup = mode === "setup";
  const wide = width >= WIDE_CONTENT_WIDTH;
  const d = useProfileDraft(profile);

  if (d.savedTargets) {
    return (
      <ProfileResult
        targets={d.savedTargets}
        isSetup={isSetup}
        onContinue={() => {
          if (isSetup) router.replace(Routes.mainHome);
          else goBack(router, Routes.mainProfile);
        }}
      />
    );
  }

  if (isSetup) return <ProfileWizard d={d} wide={wide} />;

  async function save() {
    const r = await d.submit();
    if (!r.ok && r.field) {
      const field = r.field;
      requestAnimationFrame(() => focusField(field));
    }
  }

  const personal = (
    <Section title="Thông tin cá nhân" icon="person_outline_rounded">
      <NameField d={d} />
      <DobField d={d} />
      <GenderField d={d} />
    </Section>
  );
  const body = (
    <Section title="Chỉ số cơ thể" icon="monitor_weight_rounded">
      <div className="grid grid-cols-2 items-start gap-3">
        <HeightField d={d} />
        <WeightField d={d} />
      </div>
      <BmiHint d={d} />
    </Section>
  );
  const lifestyle = (
    <Section title="Vận động & mục tiêu" icon="flag_rounded">
      <ActivityField d={d} />
      <GoalField d={d} />
      <TargetField d={d} />
    </Section>
  );

  return (
    <form
      noValidate
      onSubmit={(e) => e.preventDefault()}
      className="mx-auto"
      style={{ maxWidth: wide ? 920 : 560, padding: wide ? "8px 32px 40px" : "8px 20px 32px" }}
    >
      <style>{PROFILE_FORM_CSS}</style>
      {wide ? (
        <div className="grid grid-cols-2 items-start gap-6">
          <div className="flex flex-col gap-6">
            {personal}
            {body}
          </div>
          {lifestyle}
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {personal}
          {body}
          {lifestyle}
        </div>
      )}
      <div className={wide ? "flex justify-end" : undefined} style={{ marginTop: 28 }}>
        <NeuButton type="submit" onClick={save} loading={d.saving} tone="violetPink" height={54} width={wide ? 240 : "100%"}>
          <span className="font-baloo text-[16px] font-bold">Lưu hồ sơ</span>
        </NeuButton>
      </div>
    </form>
  );
}
