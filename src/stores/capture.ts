"use client";

// Ảnh vừa chụp/chọn ở màn camera, chuyển sang màn kết quả (Flutter truyền
// imagePath qua `extra`). Store giữ Blob (đã thu nhỏ, JPEG) + object URL để
// xem trước; clear() thu hồi URL.

import { create } from "zustand";

interface CaptureState {
  blob: Blob | null;
  url: string | null;
  /** true khi camera đã bấm ✓ và đang chuyển sang màn kết quả (đừng xoá ảnh). */
  confirmed: boolean;
  setCapture: (blob: Blob) => void;
  clearCapture: () => void;
  setConfirmed: (v: boolean) => void;
}

export const useCapture = create<CaptureState>((set, get) => ({
  blob: null,
  url: null,
  confirmed: false,
  setCapture: (blob) => {
    const old = get().url;
    if (old) URL.revokeObjectURL(old);
    set({ blob, url: URL.createObjectURL(blob), confirmed: false });
  },
  clearCapture: () => {
    const old = get().url;
    if (old) URL.revokeObjectURL(old);
    set({ blob: null, url: null, confirmed: false });
  },
  setConfirmed: (confirmed) => set({ confirmed }),
}));
