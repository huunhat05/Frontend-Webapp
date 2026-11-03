"use client";

// Ảnh đính kèm đánh giá (≤ 3): chọn là upload ngay (POST /reviews/me/images →
// key tmp/...), thu nhỏ + bỏ EXIF trên máy trước khi gửi. Ô lỗi có "Thử lại";
// ảnh cũ của đánh giá hiện bằng URL có chữ ký từ server.

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Icon } from "@/components/icons/Icon";
import { Spinner } from "@/components/neu";
import { toast } from "@/components/Toast";
import { ApiError, errorMessage } from "@/lib/api/client";
import { reviewApi } from "@/lib/api/endpoints";
import type { ReviewImage } from "@/lib/api/models";
import { resizeImageForUpload } from "@/lib/image/resize";
import { Colors, Alpha } from "@/lib/colors";

export const MAX_REVIEW_IMAGES = 3;
// Ảnh chụp màn hình cần đọc được chữ → cạnh dài 1600 thay vì 1280 như ảnh món.
const MAX_SIDE = 1600;
const QUALITY = 0.85;
const TILE = 76;

type Status = "uploading" | "ready" | "error";

export interface Attachment {
  id: string;
  key: string | null;
  /** Ảnh xem trước: object URL (ảnh mới) hoặc URL server (ảnh cũ, có thể null). */
  preview: string | null;
  status: Status;
  blob?: Blob;
}

let seq = 0;
const fromReview = (images: ReviewImage[]): Attachment[] =>
  images.map((im) => ({ id: `r${++seq}`, key: im.key, preview: im.url, status: "ready" }));

export function useReviewAttachments(initial: ReviewImage[]) {
  const [items, setItems] = useState<Attachment[]>(() => fromReview(initial));
  const alive = useRef(true);
  const urls = useRef(new Set<string>());

  useEffect(() => {
    alive.current = true;
    const owned = urls.current;
    return () => {
      alive.current = false;
      owned.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  const patch = (id: string, p: Partial<Attachment>) =>
    alive.current && setItems((prev) => prev.map((a) => (a.id === id ? { ...a, ...p } : a)));

  const upload = useCallback(async (id: string, blob: Blob) => {
    try {
      const small = await resizeImageForUpload(blob, MAX_SIDE, QUALITY);
      const r = await reviewApi.uploadImage(small);
      patch(id, { key: r.key, status: "ready" });
    } catch (e) {
      const code = e instanceof ApiError ? e.code : "";
      // Hết lượt / server chưa bật lưu ảnh: thử lại cũng vô ích → bỏ ô, báo lý do.
      if (code === "review_image_limit_exceeded" || code === "image_storage_unavailable" || code === "invalid_image") {
        if (alive.current) setItems((prev) => prev.filter((a) => a.id !== id));
      } else {
        patch(id, { status: "error" });
      }
      toast.error(errorMessage(e));
    }
  }, []);

  const add = (files: FileList | File[]) => {
    const picked = Array.from(files).filter((f) => f.type.startsWith("image/"));
    const room = MAX_REVIEW_IMAGES - items.length;
    if (picked.length > room) toast.info(`Chỉ đính kèm tối đa ${MAX_REVIEW_IMAGES} ảnh`, "photo_library_rounded");
    const fresh = picked.slice(0, Math.max(0, room)).map((blob) => {
      const preview = URL.createObjectURL(blob);
      urls.current.add(preview);
      return { id: `n${++seq}`, key: null, preview, status: "uploading" as Status, blob };
    });
    if (!fresh.length) return;
    setItems((prev) => [...prev, ...fresh]);
    fresh.forEach((a) => void upload(a.id, a.blob));
  };

  const retry = (id: string) => {
    const a = items.find((x) => x.id === id);
    if (!a?.blob) return;
    patch(id, { status: "uploading" });
    void upload(id, a.blob);
  };

  const remove = (id: string) => {
    const a = items.find((x) => x.id === id);
    if (a?.preview && urls.current.has(a.preview)) {
      URL.revokeObjectURL(a.preview);
      urls.current.delete(a.preview);
    }
    setItems((prev) => prev.filter((x) => x.id !== id));
  };

  /** Đánh giá cũ tải xong sau khi mở sheet → hiện ảnh của nó. */
  const reset = (images: ReviewImage[]) => setItems(fromReview(images));

  return {
    items,
    add,
    retry,
    remove,
    reset,
    uploading: items.some((a) => a.status === "uploading"),
    failed: items.filter((a) => a.status === "error").length,
    keys: items.filter((a) => a.status === "ready" && a.key).map((a) => a.key as string),
  };
}

export function AttachmentGrid({
  items,
  hint,
  onAdd,
  onRemove,
  onRetry,
}: {
  items: Attachment[];
  hint: string;
  onAdd: (files: FileList) => void;
  onRemove: (id: string) => void;
  onRetry: (id: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const full = items.length >= MAX_REVIEW_IMAGES;
  return (
    <div style={{ marginTop: 16 }}>
      <div className="flex items-baseline justify-between">
        <span className="font-inter text-[13px] font-semibold" style={{ color: Colors.ink2 }}>
          Ảnh đính kèm <span style={{ fontWeight: 500, color: Colors.plumFaint }}>(không bắt buộc)</span>
        </span>
        <span className="font-inter text-[11.5px] font-semibold" style={{ color: Colors.plumFaint }}>
          {items.length}/{MAX_REVIEW_IMAGES}
        </span>
      </div>

      <ul className="flex flex-wrap" style={{ gap: 10, marginTop: 8 }} aria-label="Ảnh đính kèm">
        <AnimatePresence initial={false}>
          {items.map((a, i) => (
            <motion.li
              key={a.id}
              layout
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.85 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="relative"
              style={{ width: TILE, height: TILE }}
            >
              <div
                className="h-full w-full overflow-hidden"
                style={{ borderRadius: 16, background: Colors.lavenderCard, border: `1px solid ${Colors.lavenderBorder}` }}
              >
                {a.preview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={a.preview} alt={`Ảnh đính kèm ${i + 1}`} className="h-full w-full object-cover" />
                ) : (
                  <span className="flex h-full w-full items-center justify-center" aria-label={`Ảnh đính kèm ${i + 1}`}>
                    <Icon name="broken_image_outlined" size={24} color={Colors.lavenderHint} />
                  </span>
                )}
              </div>

              {a.status === "uploading" && (
                <span
                  className="absolute inset-0 flex items-center justify-center"
                  style={{ borderRadius: 16, background: "rgba(31,22,51,0.45)" }}
                >
                  <Spinner size={22} color={Colors.white} />
                </span>
              )}
              {a.status === "error" && (
                <button
                  type="button"
                  onClick={() => onRetry(a.id)}
                  className="absolute inset-0 flex cursor-pointer flex-col items-center justify-center font-inter text-[11px] font-semibold text-white"
                  style={{ borderRadius: 16, background: "rgba(185,28,28,0.72)", gap: 2 }}
                >
                  <Icon name="refresh_rounded" size={20} color={Colors.white} />
                  Thử lại
                </button>
              )}

              {/* Nút xoá: chấm 24px nhìn thấy, vùng chạm 44px. */}
              <button
                type="button"
                onClick={() => onRemove(a.id)}
                aria-label={`Xoá ảnh ${i + 1}`}
                className="absolute flex cursor-pointer items-center justify-center"
                style={{ top: -12, right: -12, width: 44, height: 44 }}
              >
                <span
                  className="flex items-center justify-center rounded-full"
                  style={{ width: 24, height: 24, background: Colors.inkSoft, border: `2px solid ${Colors.white}`, boxShadow: `0 2px 6px ${Alpha.black20}` }}
                >
                  <Icon name="close_rounded" size={14} color={Colors.white} />
                </span>
              </button>
            </motion.li>
          ))}
        </AnimatePresence>

        {!full && (
          <li style={{ width: TILE, height: TILE }}>
            <button
              type="button"
              onClick={() => input.current?.click()}
              className="flex h-full w-full cursor-pointer flex-col items-center justify-center transition-colors hover:bg-[#F3EEFB]"
              style={{ borderRadius: 16, border: "1.5px dashed #C9BCE3", background: "#FAF8FD", gap: 3 }}
            >
              <Icon name="add_photo_alternate_rounded" size={24} color="#7C5CC4" />
              <span className="font-inter text-[11px] font-semibold" style={{ color: "#6B4FB0" }}>
                Thêm ảnh
              </span>
            </button>
          </li>
        )}
      </ul>

      <p className="flex items-start font-inter text-[11.5px] leading-[1.45]" style={{ color: "#8A839A", marginTop: 8, gap: 5 }}>
        <Icon name="lock_outline_rounded" size={13} color={Colors.lavenderHint} />
        <span>{hint}</span>
      </p>

      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        hidden
        onChange={(e) => {
          if (e.target.files?.length) onAdd(e.target.files);
          e.target.value = "";
        }}
      />
    </div>
  );
}
