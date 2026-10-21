import { forwardRef } from "react";
import { clsx } from "clsx";
import { flatBorder, insetShadow, NeuDepth, NeuTones, raisedShadow, type NeuTone } from "@/lib/neu";

export interface NeuSurfaceProps extends React.HTMLAttributes<HTMLDivElement> {
  tone?: NeuTone;
  radius: number;
  depth?: number;
  /** Lõm vào (ô nhập, trạng thái nhấn). */
  inset?: boolean;
  /** Phẳng: nền + viền mảnh cùng sắc, không bóng ([inset] vẫn thắng). */
  flat?: boolean;
  /** false = không vẽ bóng ngoài khi nổi. */
  elevated?: boolean;
  /** Ghi đè màu bóng tối (vd ô nhập lỗi). */
  darkShadow?: string;
  width?: number | string;
  height?: number | string;
}

/**
 * Khối neumorphism: MỘT màu nền phẳng + 2 bóng đối xứng cùng sắc nền —
 * port NeuSurface/NeuSurfacePainter. Chuyển nổi ↔ lõm có transition nhẹ.
 */
export const NeuSurface = forwardRef<HTMLDivElement, NeuSurfaceProps>(function NeuSurface(
  {
    tone = NeuTones.mainWhite,
    radius,
    depth = NeuDepth.l,
    inset = false,
    flat = false,
    elevated = true,
    darkShadow,
    width,
    height,
    className,
    style,
    children,
    ...rest
  },
  ref,
) {
  const base = tone.base;
  let boxShadow: string | undefined;
  if (inset) boxShadow = insetShadow(base, { depth, dark: darkShadow });
  // Viền vẽ BÊN TRONG như Flutter (stroke deflate .5) — CSS border sẽ làm khối to thêm 2px.
  else if (flat) boxShadow = `inset 0 0 0 1px ${flatBorder(base)}`;
  else if (elevated) boxShadow = raisedShadow(base, { depth, dark: darkShadow });

  return (
    <div
      ref={ref}
      className={clsx("neu-surface", className)}
      style={{
        background: base,
        borderRadius: radius,
        boxShadow,
        width,
        height,
        ...style,
      }}
      {...rest}
    >
      {children}
    </div>
  );
});
