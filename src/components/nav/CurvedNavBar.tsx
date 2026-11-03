"use client";

// Thanh điều hướng dưới cho mobile (< 600px) — port CurvedNavBar + NavBarPainter:
// thanh bo góc 20 với rãnh cong trượt theo tab đang chọn, icon active nổi lên
// trong rãnh với vòng trắng; FAB camera clay tím luôn ở giữa.

import { useLayoutEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue, useMotionValueEvent } from "motion/react";
import { NeuIconButton } from "@/components/neu";
import { Icon } from "@/components/icons/Icon";
import { clayLedge } from "@/lib/neu";
import { NAV_LABELS, NAV_SLOT_ICONS } from "./navIcons";
import { Colors, Alpha } from "@/lib/colors";

const BAR_H = 58;
const ACTIVE = 46;
const INACTIVE = 34;
const FAB = 60;
const EXTRA_H = 28;
const SIDE_PAD = 24;
const DEPTH = 6;
const FAB_DEPTH = 6;
const NOTCH_W = 60;
const NOTCH_D = 24;
const RADIUS = 20;
const SHOULDER = 14;
const NOTCH_DURATION = 0.24;
const ICON_DURATION = 0.22;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function barPath(w: number, h: number, notchCenterX: number, showNotch: boolean): string {
  const r = RADIUS;
  if (!showNotch) {
    return `M${r},0 H${w - r} Q${w},0 ${w},${r} V${h - r} Q${w},${h} ${w - r},${h} H${r} Q0,${h} 0,${h - r} V${r} Q0,0 ${r},0 Z`;
  }
  const nc = clamp(notchCenterX, NOTCH_W / 2 + r, w - NOTCH_W / 2 - r);
  const nL = nc - NOTCH_W / 2;
  const nR = nc + NOTCH_W / 2;
  const leftBlend = clamp(nL - SHOULDER, r, w - r);
  const rightBlend = clamp(nR + SHOULDER, r, w - r);
  return [
    `M${r},0`,
    `L${leftBlend},0`,
    `C${nL + SHOULDER * 0.5},0 ${nL + SHOULDER * 0.5},${NOTCH_D} ${nc - NOTCH_W * 0.18},${NOTCH_D}`,
    `C${nc - 6},${NOTCH_D} ${nc + 6},${NOTCH_D} ${nc + NOTCH_W * 0.18},${NOTCH_D}`,
    `C${nR - SHOULDER * 0.5},${NOTCH_D} ${nR - SHOULDER * 0.5},0 ${rightBlend},0`,
    `L${w - r},0`,
    `Q${w},0 ${w},${r}`,
    `L${w},${h - r}`,
    `Q${w},${h} ${w - r},${h}`,
    `L${r},${h}`,
    `Q0,${h} 0,${h - r}`,
    `L0,${r}`,
    `Q0,0 ${r},0 Z`,
  ].join(" ");
}

export function CurvedNavBar({ currentIndex, onTap }: { currentIndex: number; onTap: (slot: number) => void }) {
  const wrap = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(el);
    setW(el.getBoundingClientRect().width);
    return () => ro.disconnect();
  }, []);

  const track = w - SIDE_PAD * 2;
  const cx = (slot: number) => SIDE_PAD + (track * (slot + 0.5)) / 5;

  // Rãnh trượt giữa các tab. Ghi thẳng thuộc tính `d` của path mỗi khung —
  // không setState (tránh render lại cả thanh ~17 lần/lần chuyển tab).
  const notchX = useMotionValue(0);
  const showNotch = currentIndex !== 2;
  const drawPath = (x: number) => pathRef.current?.setAttribute("d", barPath(w, BAR_H, x, showNotch));
  useMotionValueEvent(notchX, "change", drawPath);
  const first = useRef(true);
  useLayoutEffect(() => {
    if (!w) return;
    const target = cx(currentIndex);
    if (first.current) {
      first.current = false;
      notchX.set(target);
      drawPath(target);
      return;
    }
    drawPath(notchX.get());
    const ctrl = animate(notchX, target, { duration: NOTCH_DURATION, ease: "easeOut" });
    return () => ctrl.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIndex, w, showNotch]);

  const totalH = BAR_H + EXTRA_H + DEPTH;
  const fabLedge = clayLedge(FAB_DEPTH);
  // Ô icon cố định ACTIVE×ACTIVE; tab thường chỉ hạ xuống + thu nhỏ (transform).
  const restBottom = DEPTH + (BAR_H - INACTIVE) / 2 + INACTIVE / 2 - ACTIVE / 2;
  const raise = BAR_H - ACTIVE / 2 - 4 - (BAR_H - INACTIVE) / 2 - INACTIVE / 2 + ACTIVE / 2;

  return (
    <nav
      aria-label="Điều hướng chính"
      className="fixed inset-x-0 bottom-0 z-40"
      style={{ padding: "0 12px calc(10px + env(safe-area-inset-bottom))", pointerEvents: "none" }}
    >
      <div ref={wrap} className="relative" style={{ height: totalH }}>
        {/* Bóng neumorphism: lớp tĩnh (box-shadow không đổi → trình duyệt vẽ một
            lần rồi giữ), thay cho filter drop-shadow phải tính lại mỗi khung khi
            path đổi. Nền trong suốt → chỗ rãnh vẫn hở. */}
        {w > 0 && (
          <div
            aria-hidden
            className="absolute left-0"
            style={{
              bottom: DEPTH,
              width: w,
              height: BAR_H,
              borderRadius: RADIUS,
              boxShadow: `-${DEPTH}px -${DEPTH}px 14px ${Alpha.white80}, ${DEPTH}px ${DEPTH}px 14px rgba(207,202,217,0.55)`,
            }}
          />
        )}
        {w > 0 && (
          <svg aria-hidden className="absolute left-0" width={w} height={BAR_H} style={{ bottom: DEPTH, overflow: "visible" }}>
            <path ref={pathRef} fill={Colors.neuMain} />
          </svg>
        )}

        {w > 0 &&
          [0, 1, 3, 4].map((slot) => {
            const active = slot === currentIndex;
            const SlotIcon = NAV_SLOT_ICONS[slot as 0 | 1 | 3 | 4];
            return (
              <motion.button
                key={slot}
                type="button"
                aria-label={NAV_LABELS[slot]}
                aria-current={active ? "page" : undefined}
                onClick={() => onTap(slot)}
                className="absolute flex items-center justify-center"
                initial={false}
                animate={{ y: active ? -raise : 0 }}
                transition={{ duration: ICON_DURATION, ease: "easeOut" }}
                style={{
                  left: cx(slot) - ACTIVE / 2,
                  bottom: restBottom,
                  width: ACTIVE,
                  height: ACTIVE,
                  pointerEvents: "auto",
                  cursor: "pointer",
                  borderRadius: 999,
                }}
              >
                {/* Vòng trắng của tab đang chọn: chỉ opacity + scale. */}
                <motion.span
                  aria-hidden
                  className="absolute inset-0 rounded-full"
                  initial={false}
                  animate={{ opacity: active ? 1 : 0, scale: active ? 1 : 0.7 }}
                  transition={{ duration: ICON_DURATION, ease: "easeOut" }}
                  style={{ background: Colors.white, border: `1px solid ${Colors.lavenderBorder}`, boxShadow: "0 4px 12px rgba(98,51,196,0.2)" }}
                />
                <motion.span
                  className="relative flex"
                  initial={false}
                  animate={{ opacity: active ? 1 : 0.65, scale: active ? 1 : INACTIVE / (ACTIVE - 10) }}
                  transition={{ duration: ICON_DURATION, ease: "easeOut" }}
                >
                  <SlotIcon size={ACTIVE - 10} />
                </motion.span>
              </motion.button>
            );
          })}

        {w > 0 && (
          <motion.div
            className="absolute"
            style={{
              left: cx(2) - FAB / 2,
              bottom: DEPTH + BAR_H - FAB / 2 - 8 - fabLedge,
              pointerEvents: "auto",
            }}
            initial={false}
            animate={{ scale: currentIndex === 2 ? 1.08 : 1 }}
            transition={{ duration: ICON_DURATION, ease: "easeOut" }}
          >
            <NeuIconButton size={FAB} tone="violet" depth={FAB_DEPTH} label="Chụp món ăn" onClick={() => onTap(2)}>
              <Icon name="add_rounded" size={34} />
            </NeuIconButton>
          </motion.div>
        )}
      </div>
    </nav>
  );
}
