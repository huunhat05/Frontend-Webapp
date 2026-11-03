"use client";

// Menu tuỳ chọn (PopupMenuButton) của AI Coach.

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { Colors, Alpha } from "@/lib/colors";

export function CoachMenu({ onClear }: { onClear: () => void }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const itemRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    itemRef.current?.focus();
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={wrap} className="relative">
      <button
        type="button"
        aria-label="Tuỳ chọn"
        title="Tuỳ chọn"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex items-center justify-center rounded-full transition-colors hover:bg-black/[0.05]"
        style={{ width: 48, height: 48, color: Colors.inkSoft, cursor: "pointer" }}
      >
        <Icon name="more_vert_rounded" size={24} />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 z-50 bg-white"
          style={{
            top: "100%",
            minWidth: 112,
            padding: "8px 0",
            borderRadius: 16,
            boxShadow: `0 5px 5px -3px ${Alpha.black20}, 0 8px 10px 1px rgba(0,0,0,0.14), 0 3px 14px 2px ${Alpha.black12}`,
          }}
        >
          <button
            ref={itemRef}
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onClear();
            }}
            className="flex w-full items-center whitespace-nowrap transition-colors hover:bg-black/[0.05]"
            style={{ minHeight: 48, padding: "0 16px", cursor: "pointer" }}
          >
            <Icon name="delete_outline_rounded" size={20} color={Colors.danger} />
            <span className="font-inter" style={{ marginLeft: 10, fontSize: 14, color: Colors.inkSoft }}>
              Xoá lịch sử trò chuyện
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
