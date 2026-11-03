"use client";

// Danh tính người dùng ở đầu tab Hồ sơ: hook dữ liệu + thẻ danh thiếp (bản PC).

import Link from "next/link";
import { Icon } from "@/components/icons/Icon";
import { ProBadge } from "@/components/pro/ProBadge";
import { GOAL_LABEL, isPro } from "@/lib/api/models";
import { NeuRadius } from "@/lib/neu";
import { useEntitlements, useProfile } from "@/lib/query";
import { Routes } from "@/lib/routes";
import { useAuth } from "@/stores/auth";
import { Alpha } from "@/lib/colors";
import { T } from "./profileScreenTheme";

/** Tên / email / mục tiêu hiển thị ở đầu trang Hồ sơ. */
export function useIdentity() {
  const email = useAuth((s) => s.email);
  const { data: profile } = useProfile();
  const { data: ent } = useEntitlements();
  // Ưu tiên fullName từ hồ sơ sức khỏe; fallback về phần trước @ của email.
  const fullName = profile?.fullName?.trim();
  const localPart = email && email.includes("@") ? email.split("@")[0] : "";
  const name = fullName ? fullName : localPart ? localPart : "Người dùng Snaf";
  return {
    name,
    email: email ? email : "—",
    initial: name ? name[0].toUpperCase() : "S",
    isPro: isPro(ent),
    goalLabel: profile?.goal ? GOAL_LABEL[profile.goal] : null,
  };
}

const GRADIENT_TL_BR = `linear-gradient(130deg, ${T.primary}, ${T.secondary})`;

/** "Danh thiếp" ở cột trái bản PC. */
export function IdentityCard() {
  const id = useIdentity();
  return (
    <div className="overflow-hidden" style={{ borderRadius: NeuRadius.card, background: GRADIENT_TL_BR, padding: "28px 20px 20px" }}>
      <div className="flex flex-col items-center">
        <div
          className="flex items-center justify-center rounded-full bg-white font-inter text-[34px] font-bold"
          style={{ width: 84, height: 84, color: T.primary }}
          aria-hidden
        >
          {id.initial}
        </div>
        <div className="mt-3.5 flex max-w-full items-center justify-center">
          <span className="min-w-0 truncate font-baloo text-[22px] font-bold leading-[1.2] text-white">{id.name}</span>
          {id.isPro && (
            <span className="ml-2 shrink-0">
              <ProBadge fontSize={10} />
            </span>
          )}
        </div>
        <div className="mt-0.5 max-w-full truncate font-inter text-[13px]" style={{ color: Alpha.white80 }}>
          {id.email}
        </div>
        {id.goalLabel && (
          <div
            className="mt-2.5 font-inter text-[12px] font-semibold text-white"
            style={{ padding: "5px 12px", background: Alpha.white20, borderRadius: 10 }}
          >
            Mục tiêu: {id.goalLabel}
          </div>
        )}
        <Link
          href={Routes.profileEdit}
          className="mt-[18px] flex w-full items-center justify-center font-inter text-[14px] font-semibold text-white transition-colors hover:bg-white/25"
          style={{ height: 44, background: "rgba(255,255,255,0.18)", borderRadius: 14 }}
        >
          <Icon name="edit_outlined" size={18} />
          <span className="ml-2">Chỉnh sửa hồ sơ</span>
        </Link>
      </div>
    </div>
  );
}
