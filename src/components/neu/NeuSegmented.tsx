"use client";

import { motion } from "motion/react";
import { NeuDepth, NeuTones, type NeuTone } from "@/lib/neu";
import { NeuSurface } from "./NeuSurface";
import { NeuInsetShell } from "./NeuTextField";
import { ErrorShake, NeuFieldError } from "./NeuFieldError";

export interface NeuSegmentedProps<T extends string> {
  options: readonly (readonly [T, string])[];
  value: T | null | undefined;
  onChange: (v: T) => void;
  selectedStyle: React.CSSProperties;
  unselectedStyle: React.CSSProperties;
  error?: string | null;
  thumbTone?: NeuTone;
  height?: number;
  main?: boolean;
  label?: string;
}

/** Segmented control: rãnh lõm + thumb nổi trượt (port NeuSegmented). */
export function NeuSegmented<T extends string>({
  options,
  value,
  onChange,
  selectedStyle,
  unselectedStyle,
  error,
  thumbTone = NeuTones.authPurple,
  height = 54,
  main = false,
  label,
}: NeuSegmentedProps<T>) {
  const n = options.length;
  const idx = options.findIndex((o) => o[0] === value);
  const pad = 5;
  const inner = height - pad * 2;
  return (
    <div>
      <ErrorShake error={error}>
        <NeuInsetShell height={height} hasError={!!error} main={main} padding={pad}>
          <div role="radiogroup" aria-label={label} className="relative flex h-full">
            <motion.div
              aria-hidden
              className="absolute top-0"
              style={{ width: `${100 / n}%`, height: inner }}
              initial={false}
              animate={{ left: `${(100 / n) * Math.max(0, idx)}%`, opacity: idx < 0 ? 0 : 1 }}
              transition={{ type: "spring", stiffness: 380, damping: 22 }}
            >
              <NeuSurface tone={thumbTone} radius={inner / 2} depth={NeuDepth.s} height={inner} />
            </motion.div>
            {options.map(([v, text], i) => (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={i === idx}
                onClick={() => onChange(v)}
                className="relative z-10 flex flex-1 items-center justify-center truncate px-1"
                style={{ height: inner, cursor: "pointer", transition: "color 150ms", ...(i === idx ? selectedStyle : unselectedStyle) }}
              >
                {text}
              </button>
            ))}
          </div>
        </NeuInsetShell>
      </ErrorShake>
      <NeuFieldError message={error} />
    </div>
  );
}
