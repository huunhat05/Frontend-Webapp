import { Colors } from "@/lib/colors";
// Thu nhỏ ảnh trước khi upload (như image_picker maxWidth/maxHeight 1280,
// quality 82 của bản Flutter web): cạnh dài ≤ 1280px, JPEG ~0.82. Vẽ lại qua
// canvas nên EXIF/GPS bị loại bỏ. Giải mã bằng createImageBitmap +
// OffscreenCanvas (ngoài luồng chính) khi trình duyệt hỗ trợ.

export const UPLOAD_MAX_SIDE = 1280;
export const UPLOAD_QUALITY = 0.82;

function fit(w: number, h: number, maxSide: number) {
  const scale = Math.min(1, maxSide / Math.max(w, h));
  return { w: Math.max(1, Math.round(w * scale)), h: Math.max(1, Math.round(h * scale)) };
}

async function encode(source: CanvasImageSource, sw: number, sh: number, maxSide: number, quality: number): Promise<Blob | null> {
  const { w, h } = fit(sw, sh, maxSide);
  if (typeof OffscreenCanvas !== "undefined") {
    const canvas = new OffscreenCanvas(w, h);
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.fillStyle = Colors.white;
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(source, 0, 0, w, h);
    return canvas.convertToBlob({ type: "image/jpeg", quality });
  }
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = Colors.white;
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(source, 0, 0, w, h);
  return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
}

/** Ảnh người dùng chọn → JPEG nhỏ. Lỗi giải mã → trả ảnh gốc (an toàn). */
export async function resizeImageForUpload(
  src: Blob,
  maxSide = UPLOAD_MAX_SIDE,
  quality = UPLOAD_QUALITY,
): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(src, { imageOrientation: "from-image" });
    try {
      return (await encode(bmp, bmp.width, bmp.height, maxSide, quality)) ?? src;
    } finally {
      bmp.close();
    }
  } catch {
    return src;
  }
}

/** Khung hình hiện tại của <video> → JPEG nhỏ (null nếu video chưa có hình). */
export async function captureVideoFrame(
  video: HTMLVideoElement,
  maxSide = UPLOAD_MAX_SIDE,
  quality = UPLOAD_QUALITY,
): Promise<Blob | null> {
  if (!video.videoWidth || !video.videoHeight) return null;
  return encode(video, video.videoWidth, video.videoHeight, maxSide, quality);
}
