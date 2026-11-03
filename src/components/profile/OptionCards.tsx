"use client";

// Nhóm lựa chọn dạng thẻ (radiogroup): mũi tên chuyển lựa chọn, roving tabindex.

import { useRef } from "react";
import { Icon } from "@/components/icons/Icon";
import { NeuFieldError, NeuSurface } from "@/components/neu";
import { NeuTones } from "@/lib/neu";
import { Colors } from "@/lib/colors";

export interface OptionView {
  label: string;
  icon: React.ReactNode;
  desc?: string;
}


export function OptionGroup<T extends string>({
  label,
  values,
  selected,
  onChange,
  view,
  error,
  layout,
  fieldKey,
}: {
  label: string;
  values: readonly T[];
  selected: T | null;
  onChange: (v: T) => void;
  view: (v: T) => OptionView;
  error?: string | null;
  /** list: mỗi thẻ một hàng (icon + nhãn + mô tả); tiles: thẻ dọc chia đều một hàng. */
  layout: "list" | "tiles";
  fieldKey: string;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const tabIndexOf = (i: number) => (selected ? (values[i] === selected ? 0 : -1) : i === 0 ? 0 : -1);

  function onKeyDown(e: React.KeyboardEvent, i: number) {
    const fwd = e.key === "ArrowDown" || e.key === "ArrowRight";
    const back = e.key === "ArrowUp" || e.key === "ArrowLeft";
    if (!fwd && !back) return;
    e.preventDefault();
    const next = (i + (fwd ? 1 : -1) + values.length) % values.length;
    onChange(values[next]);
    refs.current[next]?.focus();
  }

  return (
    <div data-pf={fieldKey}>
      <div
        role="radiogroup"
        aria-label={label}
        aria-invalid={!!error || undefined}
        className={layout === "tiles" ? "grid grid-cols-3" : "flex flex-col"}
        style={{ gap: layout === "tiles" ? 10 : 10 }}
      >
        {values.map((v, i) => {
          const isSel = v === selected;
          const o = view(v);
          return (
            <button
              key={v}
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              role="radio"
              aria-checked={isSel}
              tabIndex={tabIndexOf(i)}
              onClick={() => onChange(v)}
              onKeyDown={(e) => onKeyDown(e, i)}
              className="neu-btn block min-w-0 text-left"
              style={{ cursor: "pointer", borderRadius: 20 }}
            >
              <NeuSurface
                tone={isSel ? NeuTones.violet : NeuTones.mainWhite}
                radius={20}
                depth={4}
                flat={!isSel}
                style={{
                  minHeight: layout === "tiles" ? 96 : 64,
                  padding: layout === "tiles" ? "14px 8px" : "10px 14px",
                  transition: "box-shadow 160ms ease, background 160ms ease",
                }}
                className={layout === "tiles" ? "flex flex-col items-center justify-center gap-2" : "flex items-center gap-3"}
              >
                <span
                  className="flex shrink-0 items-center justify-center"
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 14,
                    background: isSel ? "rgba(255,255,255,0.55)" : Colors.primarySoft,
                    color: isSel ? Colors.violetDeep : Colors.primary,
                  }}
                >
                  {o.icon}
                </span>
                <span className={layout === "tiles" ? "text-center" : "min-w-0 flex-1"}>
                  <span className="block font-baloo text-[15px] font-bold leading-tight" style={{ color: isSel ? Colors.violetDeep : Colors.inkSoft }}>
                    {o.label}
                  </span>
                  {o.desc && (
                    <span className="mt-0.5 block font-inter text-[12.5px] leading-snug" style={{ color: isSel ? Colors.violetDeep : Colors.profileMuted }}>
                      {o.desc}
                    </span>
                  )}
                </span>
                {layout === "list" && (
                  <Icon
                    name={isSel ? "check_circle_rounded" : "radio_button_off_rounded"}
                    size={22}
                    color={isSel ? Colors.violetDeep : "#8A8497"}
                  />
                )}
              </NeuSurface>
            </button>
          );
        })}
      </div>
      <NeuFieldError message={error} tailX={16} />
    </div>
  );
}

/** Ký hiệu giới tính vẽ bằng SVG (bộ icon chưa có). */
export function GenderGlyph({ kind, size = 24 }: { kind: "MALE" | "FEMALE" | "OTHER"; size?: number }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" style={{ flexShrink: 0 }}>
      {kind === "MALE" && (
        <g {...common}>
          <circle cx="10" cy="14" r="5" />
          <path d="M14 10l6-6M15 4h5v5" />
        </g>
      )}
      {kind === "FEMALE" && (
        <g {...common}>
          <circle cx="12" cy="9" r="5" />
          <path d="M12 14v7M9 18h6" />
        </g>
      )}
      {kind === "OTHER" && (
        <g {...common}>
          <circle cx="12" cy="8" r="3.5" />
          <path d="M5 20c0-3.9 3.1-6 7-6s7 2.1 7 6" />
        </g>
      )}
    </svg>
  );
}
