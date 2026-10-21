// Tiện ích canvas dùng chung cho nền thương hiệu (hạt, chấm theo con trỏ).

export interface CanvasSize {
  w: number;
  h: number;
}

/**
 * Giữ canvas khớp kích thước phần tử (có tính devicePixelRatio) và gọi
 * [onResize] mỗi khi đổi cỡ. Trả về hàm dọn dẹp.
 */
export function attachCanvas(canvas: HTMLCanvasElement, onResize: (size: CanvasSize) => void): () => void {
  const apply = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    canvas.getContext("2d")?.setTransform(dpr, 0, 0, dpr, 0, 0);
    onResize({ w, h });
  };
  apply();
  const ro = new ResizeObserver(apply);
  ro.observe(canvas);
  return () => ro.disconnect();
}

/** PRNG có seed (mulberry32) — bố cục hạt ổn định giữa các lần render. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
