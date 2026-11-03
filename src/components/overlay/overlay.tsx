"use client";

// Hệ thống lớp phủ kiểu mệnh lệnh — tương đương showModalBottomSheet /
// showDialog của Flutter: gọi từ bất kỳ đâu, trả Promise với giá trị khi đóng.
//
//   const item = await showSheet<MealItemInput>((close) => <MealItemForm onSave={close} />);
//   await showDialog((close) => <NeuDialogShell ... />, { dismissible: false });

import { create } from "zustand";
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useDragControls } from "motion/react";
import { NeuTones } from "@/lib/neu";
import { BREAKPOINT_TABLET } from "@/lib/useBreakpoint";
import { Alpha } from "@/lib/colors";

type Close<T> = (value?: T) => void;

interface OverlayEntry {
  id: number;
  kind: "sheet" | "dialog";
  /** Trang lúc mở — lớp phủ thuộc về trang đó, đổi trang thì đóng. */
  path: string;
  render: (close: Close<unknown>) => React.ReactNode;
  dismissible: boolean;
  resolve: (v: unknown) => void;
  /** dialog: rộng tối đa (px). sheet: rộng tối đa trên màn rộng (mặc định 560). */
  maxWidth?: number;
  /** sheet: true = tự vẽ nền (body trong suốt), false = sheet nền neu bo góc trên 28. */
  bare?: boolean;
  /** sheet: mở trong tab (navigator của nhánh, như showModalBottomSheet mặc định). */
  inShell?: boolean;
  barrierColor?: string;
}

export const useOverlays = create<{ stack: OverlayEntry[] }>(() => ({ stack: [] }));
let seq = 0;

function push<T>(entry: Omit<OverlayEntry, "id" | "resolve" | "path">): Promise<T | undefined> {
  return new Promise((resolve) => {
    const id = ++seq;
    const path = window.location.pathname;
    useOverlays.setState((s) => ({ stack: [...s.stack, { ...entry, id, path, resolve: resolve as (v: unknown) => void }] }));
  });
}

function closeEntry(id: number, value?: unknown) {
  const entry = useOverlays.getState().stack.find((e) => e.id === id);
  if (!entry) return;
  useOverlays.setState((s) => ({ stack: s.stack.filter((e) => e.id !== id) }));
  entry.resolve(value);
}

export interface SheetOptions {
  dismissible?: boolean;
  maxWidth?: number;
  /** Nội dung tự vẽ nền/bo góc (vd paywall). */
  bare?: boolean;
  /**
   * Mở từ một tab chính (như showModalBottomSheet KHÔNG useRootNavigator của
   * Flutter): trên mobile thanh nav cong vẫn nằm trên, không bị phủ mờ, và
   * đáy sheet chừa chỗ cho nav qua biến CSS --sheet-bottom-inset.
   */
  inShell?: boolean;
}

/** Bottom sheet (mobile trượt từ dưới lên; màn rộng thu hẹp ≤ 560px, căn giữa). */
export function showSheet<T = void>(render: (close: Close<T>) => React.ReactNode, opts: SheetOptions = {}) {
  return push<T>({
    kind: "sheet",
    render: render as OverlayEntry["render"],
    dismissible: opts.dismissible ?? true,
    maxWidth: opts.maxWidth ?? 560,
    bare: opts.bare,
    inShell: opts.inShell,
  });
}

export interface DialogOptions {
  dismissible?: boolean;
  maxWidth?: number;
  barrierColor?: string;
}

/** Dialog giữa màn (lề 32×24 như Dialog Flutter). Nội dung tự vẽ khung. */
export function showDialog<T = void>(render: (close: Close<T>) => React.ReactNode, opts: DialogOptions = {}) {
  return push<T>({
    kind: "dialog",
    render: render as OverlayEntry["render"],
    dismissible: opts.dismissible ?? true,
    maxWidth: opts.maxWidth ?? 400,
    barrierColor: opts.barrierColor,
  });
}

/** Đóng mọi lớp phủ (vd khi đăng xuất / đổi trang). */
export function closeAllOverlays() {
  useOverlays.getState().stack.forEach((e) => closeEntry(e.id));
}

export function OverlayHost() {
  const stack = useOverlays((s) => s.stack);
  const path = usePathname();

  // Lớp phủ thuộc về trang đã mở nó: đổi trang (nav, nút back của trình
  // duyệt/cử chỉ vuốt lùi, bị đá ra màn đăng nhập...) thì đóng, không để nó
  // nổi trên trang mới và khoá cuộn.
  useEffect(() => {
    useOverlays
      .getState()
      .stack.filter((e) => e.path !== path)
      .forEach((e) => closeEntry(e.id));
  }, [path]);

  // Khoá cuộn trang nền khi có lớp phủ.
  useEffect(() => {
    if (!stack.length) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [stack.length]);

  // Esc đóng lớp trên cùng (nếu cho phép).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const top = useOverlays.getState().stack.at(-1);
      if (top?.dismissible) closeEntry(top.id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (typeof document === "undefined") return null;
  return createPortal(
    <AnimatePresence>
      {stack.map((e) => (e.kind === "sheet" ? <SheetLayer key={e.id} entry={e} /> : <DialogLayer key={e.id} entry={e} />))}
    </AnimatePresence>,
    document.body,
  );
}

function useFocusOnOpen() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.focus({ preventScroll: true });
    return () => prev?.focus?.({ preventScroll: true });
  }, []);
  return ref;
}

function Barrier({ entry, color }: { entry: OverlayEntry; color: string }) {
  return (
    <motion.div
      className="fixed inset-0"
      style={{ background: color }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onClick={() => entry.dismissible && closeEntry(entry.id)}
      aria-hidden
    />
  );
}

function SheetLayer({ entry }: { entry: OverlayEntry }) {
  const ref = useFocusOnOpen();
  const close: Close<unknown> = (v) => closeEntry(entry.id, v);
  // Chỉ kéo-để-đóng từ dải trên cùng (chỗ thanh kéo) — kéo trong thân sheet là
  // cuộn nội dung, không được giành cử chỉ với danh sách bên trong.
  const drag = useDragControls();
  // Chỉ mobile có thanh nav cong (z-40); màn rộng dùng sidebar → phủ bình thường.
  const underNav = entry.inShell && window.innerWidth < BREAKPOINT_TABLET;
  return (
    <div
      className="fixed inset-0"
      style={{
        zIndex: underNav ? 35 : 900,
        ["--sheet-bottom-inset" as string]: underNav
          ? "calc(102px + env(safe-area-inset-bottom))"
          : "env(safe-area-inset-bottom)",
      }}
    >
      <Barrier entry={entry} color="rgba(0,0,0,0.5)" />
      <motion.div
        ref={ref}
        role="dialog"
        aria-modal
        tabIndex={-1}
        className="absolute inset-x-0 bottom-0 mx-auto outline-none"
        style={{ maxWidth: entry.maxWidth, maxHeight: "92dvh", display: "flex", flexDirection: "column" }}
        initial={{ y: "100%" }}
        animate={{ y: 0, transition: { duration: 0.3, ease: [0.2, 0, 0, 1] } }}
        exit={{ y: "100%", transition: { duration: 0.2, ease: [0.4, 0, 1, 1] } }}
        drag={entry.dismissible ? "y" : false}
        dragListener={false}
        dragControls={drag}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.6 }}
        onDragEnd={(_, info) => {
          if (info.offset.y > 120 || info.velocity.y > 700) close();
        }}
      >
        {entry.dismissible && (
          <div
            aria-hidden
            className="absolute inset-x-0 top-0 z-10 h-7 cursor-grab touch-none"
            onPointerDown={(e) => drag.start(e)}
          />
        )}
        {entry.bare ? (
          entry.render(close)
        ) : (
          <div
            className="flex min-h-0 flex-col overflow-y-auto overscroll-contain"
            style={{
              background: NeuTones.mainWhite.base,
              borderRadius: "28px 28px 0 0",
              paddingBottom: "var(--sheet-bottom-inset)",
            }}
          >
            {entry.render(close)}
          </div>
        )}
      </motion.div>
    </div>
  );
}

function DialogLayer({ entry }: { entry: OverlayEntry }) {
  const ref = useFocusOnOpen();
  const close: Close<unknown> = (v) => closeEntry(entry.id, v);
  return (
    <div className="fixed inset-0 z-[950] flex items-center justify-center" style={{ padding: "24px 32px" }}>
      <Barrier entry={entry} color={entry.barrierColor ?? Alpha.black54} />
      <motion.div
        ref={ref}
        role="dialog"
        aria-modal
        tabIndex={-1}
        className="relative w-full outline-none"
        style={{ maxWidth: entry.maxWidth, maxHeight: "100%", display: "flex", flexDirection: "column" }}
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1, transition: { duration: 0.22, ease: [0.2, 0, 0, 1] } }}
        exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.15 } }}
      >
        {entry.render(close)}
      </motion.div>
    </div>
  );
}

/** Thanh kéo nhỏ ở đầu bottom sheet. */
export function SheetHandle({ className }: { className?: string }) {
  return (
    <div className={`flex justify-center ${className ?? ""}`}>
      <span className="block h-1 w-10 rounded-sm" style={{ background: "#D9D3E6" }} />
    </div>
  );
}
