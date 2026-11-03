"use client";

import { motion, useReducedMotion } from "motion/react";
import { Icon, type IconName } from "@/components/icons/Icon";
import { NeuButton, NeuCard } from "@/components/neu";
import type { NutritionTargets } from "@/lib/api/models";
import { NeuTones } from "@/lib/neu";
import { Colors } from "@/lib/colors";

const MACROS: { key: "proteinG" | "fatG" | "carbsG"; label: string; icon: IconName; color: string; bg: string }[] = [
  { key: "proteinG", label: "Protein", icon: "egg_alt_outlined", color: Colors.successInkDeep, bg: "#D5EEE2" },
  { key: "fatG", label: "Chất béo", icon: "water_drop_rounded", color: "#8A5A00", bg: "#F3E6C2" },
  { key: "carbsG", label: "Tinh bột", icon: "grain_rounded", color: Colors.primary, bg: "#DEDCF8" },
];

export function ProfileResult({
  targets,
  isSetup,
  onContinue,
}: {
  targets: NutritionTargets;
  isSetup: boolean;
  onContinue: () => void;
}) {
  const reduce = useReducedMotion();
  return (
    <div className="mx-auto" style={{ maxWidth: 560, padding: "16px 20px 32px" }}>
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
      >
        <div className="flex flex-col items-center text-center">
          <motion.span
            className="flex items-center justify-center rounded-full"
            style={{ width: 72, height: 72, background: NeuTones.success.base, color: NeuTones.success.onColor }}
            initial={reduce ? false : { scale: 0.5 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 360, damping: 16 }}
          >
            <Icon name="check_rounded" size={40} />
          </motion.span>
          <h2 className="mt-4 font-baloo text-[24px] font-bold" style={{ color: Colors.inkSoft }} role="status">
            Đã lưu hồ sơ!
          </h2>
          <p className="mt-1.5 font-inter text-[14px]" style={{ color: Colors.profileMuted }}>
            Đây là mục tiêu dinh dưỡng hàng ngày dành cho bạn.
          </p>
        </div>

        <NeuCard tone={NeuTones.lavenderCard} padding={22} className="mt-6">
          <div className="flex flex-col items-center">
            <div className="font-baloo text-[48px] font-extrabold leading-none" style={{ color: Colors.violetInk }}>
              {targets.calories.toFixed(0)}
            </div>
            <div className="mt-1 font-inter text-[14px]" style={{ color: Colors.profileMuted }}>
              kcal / ngày
            </div>
            <div className="mt-5 grid w-full grid-cols-3 gap-2.5">
              {MACROS.map((m) => (
                <div key={m.key} className="flex flex-col items-center rounded-2xl px-1 py-3" style={{ background: Colors.white }}>
                  <span
                    className="flex items-center justify-center rounded-full"
                    style={{ width: 36, height: 36, background: m.bg, color: m.color }}
                  >
                    <Icon name={m.icon} size={20} />
                  </span>
                  <span className="mt-2 font-inter text-[17px] font-bold" style={{ color: Colors.inkSoft }}>
                    {targets[m.key].toFixed(0)}g
                  </span>
                  <span className="mt-0.5 font-inter text-[12px]" style={{ color: Colors.profileMuted }}>
                    {m.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </NeuCard>

        <div style={{ marginTop: 28 }}>
          <NeuButton onClick={onContinue} tone="violetPink" height={54}>
            <span className="font-baloo text-[16px] font-bold">{isSetup ? "Vào trang chủ" : "Xong"}</span>
          </NeuButton>
        </div>
      </motion.div>
    </div>
  );
}
