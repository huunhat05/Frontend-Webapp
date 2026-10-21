"use client";

import { DesktopFrame } from "@/components/nav/MainShell";
import { ProfileForm } from "@/components/profile/ProfileForm";

/** Chỉnh sửa hồ sơ từ tab Hồ sơ (framedPage navIndex 4). */
export function ProfileEditScreen() {
  return (
    <DesktopFrame navIndex={4}>
      <ProfileForm mode="edit" />
    </DesktopFrame>
  );
}
