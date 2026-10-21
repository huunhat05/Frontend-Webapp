"use client";

import { ProfileForm } from "@/components/profile/ProfileForm";

/** Hoàn thiện hồ sơ bắt buộc sau onboarding (không bọc khung/nav). */
export function ProfileSetupScreen() {
  return <ProfileForm mode="setup" />;
}
