"use client";

// Toast nổi ở mép TRÊN (port AppToast): thẻ sáng, bóng mềm, màu trạng thái chỉ
// ở huy hiệu icon. Toast mới thay toast cũ; chạm để đóng, vuốt lên/ngang để bỏ.

import { create } from "zustand";
import { AnimatePresence, motion } from "motion/react";
import { useEffect } from "react";
import { Icon, type IconName } from "@/components/icons/Icon";
import { NeuTones } from "@/lib/neu";
import { Colors } from "@/lib/colors";

type ToastType = "success" | "error" | "info";

interface ToastItem {
  id: number;
  message: string;
  type: ToastType;
  icon?: IconName;
}

const useToastStore = create<{ current: ToastItem | null }>(() => ({ current: null }));
let seq = 0;

function show(message: string, type: ToastType, icon?: IconName) {
  useToastStore.setState({ current: { id: ++seq, message, type, icon } });
}

export const toast = {
  success: (m: string) => show(m, "success"),
  error: (m: string) => show(m, "error"),
  info: (m: string, icon?: IconName) => show(m, "info", icon),
  hide: () => useToastStore.setState({ current: null }),
};

const STYLE: Record<ToastType, { tone: (typeof NeuTones)[keyof typeof NeuTones]; icon: IconName }> = {
  success: { tone: NeuTones.success, icon: "check_rounded" },
  error: { tone: NeuTones.error, icon: "priority_high_rounded" },
  info: { tone: NeuTones.violet, icon: "info_outline_rounded" },
};

export function Toaster() {
  const current = useToastStore((s) => s.current);

  useEffect(() => {
    if (!current) return;
    // Lỗi thường dài hơn và cần đọc kỹ → giữ lâu hơn.
    const t = setTimeout(toast.hide, current.type === "error" ? 4200 : 3000);
    return () => clearTimeout(t);
  }, [current]);

  return (
    <div
      className="pointer-events-none fixed inset-x-0 z-[1000] flex justify-center px-4"
      style={{ top: "calc(env(safe-area-inset-top) + 12px)" }}
      aria-live="polite"
    >
      <AnimatePresence>
        {current && (
          <motion.div
            key={current.id}
            className="pointer-events-auto w-full max-w-[440px]"
            initial={{ opacity: 0, y: -24 }}
            animate={{ opacity: 1, y: 0, transition: { type: "spring", stiffness: 420, damping: 24 } }}
            exit={{ opacity: 0, y: -24, transition: { duration: 0.2, ease: "easeIn" } }}
            drag
            dragSnapToOrigin
            dragElastic={0.6}
            onDragEnd={(_, info) => {
              if (info.offset.y < -30 || Math.abs(info.offset.x) > 80) toast.hide();
            }}
            onClick={toast.hide}
            role="status"
          >
            <div
              className="flex items-center gap-3"
              style={{
                padding: "12px 16px 12px 12px",
                background: Colors.cardTint,
                borderRadius: 20,
                boxShadow: "0 10px 28px -6px rgba(107,90,142,0.18), 0 2px 6px rgba(107,90,142,0.08)",
                cursor: "pointer",
              }}
            >
              <span
                className="flex h-[34px] w-[34px] shrink-0 items-center justify-center"
                style={{ background: STYLE[current.type].tone.base, borderRadius: 12 }}
              >
                <Icon name={current.icon ?? STYLE[current.type].icon} size={20} color={STYLE[current.type].tone.onColor} />
              </span>
              <span className="line-clamp-3 font-inter text-[14px] font-medium leading-[1.35] text-[#2B2440]">
                {current.message}
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
