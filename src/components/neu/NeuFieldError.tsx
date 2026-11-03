"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from "motion/react";
import { Icon } from "@/components/icons/Icon";
import { Colors } from "@/lib/colors";

/**
 * Bong bóng lỗi dưới ô nhập, có đuôi chỉ lên ô (port NeuFieldError): huy hiệu
 * "!" gradient bật nảy + chữ hồng đỏ; vào = trượt xuống + mờ dần.
 */
export function NeuFieldError({
  message,
  tailX = 22,
  fontFamily,
}: {
  message?: string | null;
  tailX?: number;
  /** Font của màn (Flutter truyền style; cỡ/màu/độ đậm vẫn cố định). */
  fontFamily?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <AnimatePresence initial={false} mode="popLayout">
      {message ? (
        <motion.div
          key={message}
          role="alert"
          initial={reduce ? false : { opacity: 0, y: -6, height: 0 }}
          animate={{ opacity: 1, y: 0, height: "auto" }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0, transition: { duration: 0.14 } }}
          transition={{ duration: 0.26, ease: [0.215, 0.61, 0.355, 1] }}
          style={{ overflow: "visible" }}
        >
          <div style={{ padding: "4px 6px 0" }}>
            <div className="field-error-bubble" style={{ ["--tail-x" as string]: `${Math.max(18, tailX - 6)}px` }}>
              <motion.span
                className="field-error-badge"
                initial={reduce ? false : { scale: 0.4, rotate: -34 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 420, damping: 11 }}
              >
                <Icon name="priority_high_rounded" size={14} color={Colors.white} />
              </motion.span>
              <span className="field-error-text" style={fontFamily ? { fontFamily } : undefined}>
                {message}
              </span>
            </div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

/** Rung ngang một lần mỗi khi xuất hiện lỗi mới (tắt khi giảm chuyển động). */
export function ErrorShake({ error, children }: { error?: string | null; children: React.ReactNode }) {
  const reduce = useReducedMotion();
  const prev = useRef(error);
  const controls = useAnimationControls();
  useEffect(() => {
    if (error && error !== prev.current && !reduce) {
      // Không remount con (giữ focus ô nhập) — chỉ chạy lại keyframe.
      controls.start({ x: [0, 6.3, -5, 3.7, -2.4, 1.2, 0], transition: { duration: 0.42, ease: "linear" } });
    }
    prev.current = error;
  }, [error, reduce, controls]);
  return <motion.div animate={controls}>{children}</motion.div>;
}
