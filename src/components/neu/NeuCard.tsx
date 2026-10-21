"use client";

import { useState } from "react";
import { NeuDepth, NeuRadius, NeuTones, type NeuTone } from "@/lib/neu";
import { NeuSurface } from "./NeuSurface";

export interface NeuCardProps extends React.HTMLAttributes<HTMLDivElement> {
  tone?: NeuTone;
  radius?: number;
  depth?: number;
  /** CSS padding; mặc định 20px. */
  padding?: number | string;
  width?: number | string;
  /** Nổi bóng — chỉ dành cho card quan trọng nhất trang hoặc card trên lớp phủ. */
  raised?: boolean;
  /** Kiểu list item: r24, d5, padding 14px 16px. */
  listItem?: boolean;
}

/** Card mặc định PHẲNG (nền + viền mảnh) — port NeuCard. */
export function NeuCard({
  tone = NeuTones.mainWhite,
  radius,
  depth,
  padding,
  width,
  raised = false,
  listItem = false,
  style,
  children,
  ...rest
}: NeuCardProps) {
  return (
    <NeuSurface
      tone={tone}
      radius={radius ?? (listItem ? NeuRadius.listItem : NeuRadius.card)}
      depth={depth ?? (listItem ? 5 : NeuDepth.l)}
      width={width}
      flat={!raised}
      style={{ padding: padding ?? (listItem ? "14px 16px" : 20), ...style }}
      {...rest}
    >
      {children}
    </NeuSurface>
  );
}

export interface NeuChipProps {
  children: React.ReactNode;
  selected?: boolean;
  onClick?: () => void;
  tone?: NeuTone;
  selectedTone?: NeuTone;
  radius?: number;
  depth?: number;
  padding?: string;
  width?: number | string;
  height?: number | string;
  className?: string;
  label?: string;
}

/** Chip: chưa chọn = phẳng, đang chọn = nổi màu violet, nhấn = lõm. */
export function NeuChip({
  children,
  selected = false,
  onClick,
  tone = NeuTones.dayChip,
  selectedTone = NeuTones.violet,
  radius = NeuRadius.tag,
  depth = NeuDepth.s,
  padding = "6px 12px",
  width,
  height,
  className,
  label,
}: NeuChipProps) {
  const [down, setDown] = useState(false);
  const body = (
    <NeuSurface
      tone={selected ? selectedTone : tone}
      radius={radius}
      depth={depth}
      inset={down && !!onClick}
      flat={!selected}
      width={width}
      height={height}
      className="flex items-center justify-center"
      style={{ padding, transition: "box-shadow 120ms ease" }}
    >
      {children}
    </NeuSurface>
  );
  if (!onClick) return <div className={className}>{body}</div>;
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={label}
      onClick={onClick}
      onPointerDown={() => setDown(true)}
      onPointerUp={() => setDown(false)}
      onPointerLeave={() => setDown(false)}
      onPointerCancel={() => setDown(false)}
      className={className ? `neu-btn ${className}` : "neu-btn"}
      style={{ width, cursor: "pointer" }}
    >
      {body}
    </button>
  );
}
