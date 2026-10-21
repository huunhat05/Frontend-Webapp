"use client";

// Thanh điều hướng dưới cho mobile (< 600px) — port CurvedNavBar + NavBarPainter:
// thanh bo góc 20 với rãnh cong trượt theo tab đang chọn, icon active nổi lên
// trong rãnh với vòng trắng; FAB camera clay tím luôn ở giữa.

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue, useMotionValueEvent } from "motion/react";
import { NeuIconButton } from "@/components/neu";
import { Icon } from "@/components/icons/Icon";
import { clayLedge } from "@/lib/neu";
import { NAV_LABELS, NAV_SLOT_ICONS } from "./navIcons";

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

  // Rãnh trượt mượt giữa các tab (290ms easeOut như bản Flutter).
  const notchX = useMotionValue(0);
  const [path, setPath] = useState("");
  const showNotch = currentIndex !== 2;
  useMotionValueEvent(notchX, "change", (x) => setPath(barPath(w, BAR_H, x, showNotch)));
  const first = useRef(true);
  useEffect(() => {
    if (!w) return;
    const target = cx(currentIndex);
    if (first.current) {
      first.current = false;
      notchX.set(target);
      setPath(barPath(w, BAR_H, target, showNotch));
      return;
    }
    setPath(barPath(w, BAR_H, notchX.get(), showNotch));
    const ctrl = animate(notchX, target, { duration: 0.29, ease: "easeOut" });
    return () => ctrl.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIndex, w, showNotch]);

  const totalH = BAR_H + EXTRA_H + DEPTH;
  const fabLedge = clayLedge(FAB_DEPTH);

  return (
    <nav
      aria-label="Điều hướng chính"
      className="fixed inset-x-0 bottom-0 z-40"
      style={{ padding: "0 12px calc(10px + env(safe-area-inset-bottom))", pointerEvents: "none" }}
    >
      <div ref={wrap} className="relative" style={{ height: totalH }}>
        {w > 0 && (
          <svg
            aria-hidden
            className="absolute left-0"
            width={w}
            height={BAR_H}
            style={{
              bottom: DEPTH,
              overflow: "visible",
              filter: `drop-shadow(-${DEPTH}px -${DEPTH}px 10px rgba(255,255,255,0.8)) drop-shadow(${DEPTH}px ${DEPTH}px 10px rgba(207,202,217,0.55))`,
            }}
          >
            <path d={path} fill="#F4F2F8" />
          </svg>
        )}

        {w > 0 &&
          [0, 1, 3, 4].map((slot) => {
            const active = slot === currentIndex;
            const size = active ? ACTIVE : INACTIVE;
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
                animate={{
                  left: cx(slot) - size / 2,
                  bottom: DEPTH + (active ? BAR_H - ACTIVE / 2 - 4 : (BAR_H - INACTIVE) / 2),
                  width: size,
                  height: size,
                  padding: active ? 4 : 0,
                }}
                transition={{ duration: 0.26, ease: "easeOut" }}
                style={{
                  pointerEvents: "auto",
                  cursor: "pointer",
                  borderRadius: 999,
                  background: active ? "#FFFFFF" : "transparent",
                  border: active ? "1px solid #E6E0F0" : "1px solid transparent",
                  boxShadow: active ? "0 4px 12px rgba(98,51,196,0.2)" : "none",
                }}
              >
                <motion.span
                  className="flex h-full w-full"
                  initial={false}
                  animate={{ opacity: active ? 1 : 0.65 }}
                  transition={{ duration: 0.2 }}
                >
                  <SlotIcon size={active ? ACTIVE - 10 : INACTIVE} />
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
            transition={{ duration: 0.26, ease: "easeOut" }}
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
