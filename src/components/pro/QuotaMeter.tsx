"use client";

import { motion } from "motion/react";
import { Icon, type IconName } from "@/components/icons/Icon";
import { quotaExhausted, type Quota } from "@/lib/api/models";
import { ProColors } from "./ProBadge";
import { Colors } from "@/lib/colors";

/** Thanh "đã dùng x/y lượt hôm nay" (trang Pro, hồ sơ) — port quota_meter.dart. */
export function QuotaMeter({ icon, label, quota }: { icon: IconName; label: string; quota: Quota }) {
  const ratio = quota.limit === 0 ? 0 : quota.used / quota.limit;
  const full = quotaExhausted(quota);
  const barColor = full ? Colors.red600 : ProColors.violet;
  return (
    <div className="flex items-center" role="group" aria-label={`${label}: đã dùng ${quota.used} trên ${quota.limit} lượt hôm nay`}>
      <Icon name={icon} size={18} color={ProColors.muted} />
      <div className="ml-2.5 min-w-0 flex-1">
        <div className="flex items-center">
          <span className="min-w-0 flex-1 font-inter text-[13px] font-medium" style={{ color: ProColors.ink }}>
            {label}
          </span>
          <span className="font-inter text-[12px] font-bold" style={{ color: full ? Colors.danger : ProColors.muted }}>
            {quota.used}/{quota.limit}
          </span>
        </div>
        <div className="mt-1.5 overflow-hidden" style={{ height: 6, borderRadius: 4, background: Colors.lavenderLine }}>
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(1, Math.max(0, ratio)) * 100}%` }}
            transition={{ duration: 0.6, ease: [0.215, 0.61, 0.355, 1] }}
            style={{ height: "100%", background: barColor }}
          />
        </div>
      </div>
    </div>
  );
}
