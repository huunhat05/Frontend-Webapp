"use client";

// Ảnh bữa ăn (thumbnail 64x64) và xem toàn màn hình.

import { useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { showDialog } from "@/components/overlay/overlay";
import { Colors, Alpha } from "@/lib/colors";

/**
 * Ảnh bữa ăn (URL ký tạm). Ảnh nhỏ cố định 64×64, tải lười + giải mã bất đồng bộ.
 * Chạm để xem toàn màn hình. Lỗi/hết hạn thì ẩn đi.
 */
export function MealPhoto({ url }: { url: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    <button
      type="button"
      onClick={() => openPhotoFullScreen(url)}
      aria-label="Xem ảnh bữa ăn"
      className="neu-btn shrink-0"
      style={{ width: 64, height: 64, marginRight: 12, borderRadius: 14, overflow: "hidden", background: Colors.divider, cursor: "pointer" }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={url}
        alt="Ảnh bữa ăn"
        width={64}
        height={64}
        loading="lazy"
        decoding="async"
        draggable={false}
        onError={() => setFailed(true)}
        style={{ width: 64, height: 64, objectFit: "cover", display: "block" }}
      />
    </button>
  );
}

function openPhotoFullScreen(url: string) {
  void showDialog<void>(
    (close) => <FullScreenPhoto url={url} onClose={() => close()} />,
    { barrierColor: Alpha.black87, maxWidth: 4000 },
  );
}

function FullScreenPhoto({ url, onClose }: { url: string; onClose: () => void }) {
  const [failed, setFailed] = useState(false);
  return (
    <button
      type="button"
      onClick={onClose}
      aria-label="Đóng ảnh"
      className="neu-btn flex w-full items-center justify-center"
      style={{ display: "flex", cursor: "zoom-out", maxHeight: "calc(100dvh - 48px)" }}
    >
      {failed ? (
        <Icon name="broken_image_outlined" size={48} color="rgba(255,255,255,0.54)" />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt="Ảnh bữa ăn"
          decoding="async"
          onError={() => setFailed(true)}
          style={{ maxWidth: "100%", maxHeight: "calc(100dvh - 48px)", objectFit: "contain" }}
        />
      )}
    </button>
  );
}
