"use client";

// Tab Hồ sơ — port profile_screen.dart. Container < 760px: header gradient
// thu gọn khi cuộn (SliverAppBar 180 → 56, pinned) + danh sách 1 cột. >= 760px:
// bố cục PC 2 cột.

import { BOTTOM_NAV_SPACE, PageHeader } from "@/components/nav/MainShell";
import { PlanCard } from "@/components/pro/PlanCard";
import { useElementWidth } from "@/components/pro/useElementWidth";
import { showReviewSheet } from "@/components/review/ReviewSheet";
import { CollapsingHeader } from "@/components/profile/ProfileCollapsingHeader";
import { BodyCard, StatsRow } from "@/components/profile/ProfileBodyStats";
import { IdentityCard } from "@/components/profile/ProfileIdentityCard";
import { LogoutButton, SectionLabel, SettingsGroup, showAboutDialog, type SettingItem } from "@/components/profile/ProfileSettings";
import { useMyReview } from "@/lib/query";
import { Routes } from "@/lib/routes";
import { useBreakpoint } from "@/lib/useBreakpoint";
import { useRouter } from "next/navigation";
import { Colors } from "@/lib/colors";

const DESKTOP_WIDTH = 760;

export function ProfileScreen() {
  const [ref, width] = useElementWidth<HTMLDivElement>();
  const { isWide } = useBreakpoint();
  const router = useRouter();
  const desktop = width >= DESKTOP_WIDTH;
  const review = useMyReview().data;

  const settings: SettingItem[] = [
    { icon: "person_outline_rounded", label: "Chỉnh sửa hồ sơ", onTap: () => router.push(Routes.profileEdit) },
    { icon: "lock_outline_rounded", label: "Đổi mật khẩu", onTap: () => router.push(Routes.profileChangePassword) },
    {
      icon: "star_rounded",
      label: "Đánh giá Snaf",
      trailing: review ? `${review.rating}★` : undefined,
      onTap: () => void showReviewSheet({ mode: "profile" }),
    },
    { icon: "info_outline_rounded", label: "Về Snaf", onTap: showAboutDialog },
  ];

  return (
    <div ref={ref} className="min-h-dvh" style={{ background: Colors.white }}>
      {width === 0 ? null : desktop ? (
        <div style={{ padding: "28px 32px 40px" }}>
          <PageHeader title="Hồ sơ" subtitle="Tài khoản, gói đang dùng và chỉ số cơ thể của bạn." />
          <div className="mt-6 flex items-start">
            <div className="flex shrink-0 flex-col" style={{ width: 340 }}>
              <IdentityCard />
              <div className="mt-4">
                <StatsRow />
              </div>
              <div className="mt-5">
                <SectionLabel>Tài khoản</SectionLabel>
              </div>
              <div className="mt-2">
                <SettingsGroup items={settings} />
              </div>
              <div className="mt-5">
                <LogoutButton />
              </div>
            </div>
            <div style={{ width: 28 }} />
            <div className="flex min-w-0 flex-1 flex-col">
              <PlanCard />
              <div style={{ height: 24 }} />
              <SectionLabel>Chỉ số cơ thể</SectionLabel>
              <div className="mt-2">
                <BodyCard />
              </div>
            </div>
          </div>
        </div>
      ) : (
        <>
          <CollapsingHeader width={width} />
          <div style={{ padding: `16px 20px ${isWide ? "32px" : BOTTOM_NAV_SPACE}` }}>
            {/* Gói Free/Pro + lượt AI hôm nay */}
            <PlanCard />
            <div style={{ height: 20 }} />
            {/* Chuỗi ngày / kỷ lục / điểm — số thật từ GET /home. */}
            <StatsRow />
            <div style={{ height: 20 }} />
            <SectionLabel>Chỉ số cơ thể</SectionLabel>
            <div className="mt-2">
              <BodyCard />
            </div>
            <div style={{ height: 20 }} />
            <SectionLabel>Tài khoản</SectionLabel>
            <div className="mt-2">
              <SettingsGroup items={settings} />
            </div>
            <div style={{ height: 20 }} />
            <LogoutButton />
          </div>
        </>
      )}
    </div>
  );
}
