"use client";

// Camera trên web qua getUserMedia: ưu tiên camera sau, lật vòng qua các camera
// hiện có. Dừng mọi track khi unmount, khi tab bị ẩn, khi không còn cần live.

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";

function subscribeVisibility(cb: () => void) {
  document.addEventListener("visibilitychange", cb);
  return () => document.removeEventListener("visibilitychange", cb);
}

/** Dịch lỗi camera trên web thành thông báo tiếng Việt ngắn gọn. */
export function cameraErrorMessage(e: unknown): string {
  const raw = e instanceof Error ? `${e.name} ${e.message}` : String(e);
  const t = raw.toLowerCase();
  if (t.includes("denied") || t.includes("notallowed") || t.includes("permission")) {
    return "Bạn chưa cấp quyền camera cho trình duyệt. Hãy cho phép camera hoặc tải ảnh lên.";
  }
  if (t.includes("notfound") || t.includes("no camera") || t.includes("overconstrained")) {
    return "Không tìm thấy camera. Hãy tải ảnh lên.";
  }
  if (t.includes("notreadable") || t.includes("inuse")) {
    return "Camera đang được ứng dụng khác sử dụng. Hãy tải ảnh lên.";
  }
  if (t.includes("secure") || t.includes("https")) {
    return "Trình duyệt chỉ cho dùng camera trên kết nối HTTPS. Hãy tải ảnh lên.";
  }
  return "Không thể mở camera. Hãy tải ảnh lên.";
}

function open(deviceId?: string) {
  const size = { width: { ideal: 1920 }, height: { ideal: 1080 } };
  return navigator.mediaDevices.getUserMedia({
    video: deviceId ? { deviceId: { exact: deviceId }, ...size } : { facingMode: { ideal: "environment" }, ...size },
    audio: false,
  });
}

export function useCamera(live: boolean) {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [deviceId, setDeviceId] = useState<string | undefined>();
  const [error, setError] = useState<string | null>(null);
  const visible = useSyncExternalStore(
    subscribeVisibility,
    () => document.visibilityState === "visible",
    () => true,
  );

  useEffect(() => {
    if (!live || !visible || error) return;
    let cancelled = false;
    let s: MediaStream | null = null;
    const stop = (m: MediaStream | null) => m?.getTracks().forEach((t) => t.stop());
    (async () => {
      try {
        if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
          throw new Error("secure https");
        }
        s = await open(deviceId);
        if (cancelled) {
          stop(s);
          return;
        }
        const list = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "videoinput");
        if (cancelled) {
          stop(s);
          return;
        }
        setDevices(list);
        setStream(s);
      } catch (e) {
        if (!cancelled) setError(cameraErrorMessage(e));
      }
    })();
    return () => {
      cancelled = true;
      stop(s);
    };
  }, [live, visible, error, deviceId]);

  const flip = useCallback(() => {
    if (devices.length < 2) return;
    const current = stream?.getVideoTracks()[0]?.getSettings().deviceId;
    const idx = devices.findIndex((d) => d.deviceId === current);
    setDeviceId(devices[(idx + 1) % devices.length].deviceId);
  }, [devices, stream]);

  return {
    /** Luồng đang chạy (null khi chưa sẵn sàng / đã dừng). */
    stream: stream?.active ? stream : null,
    /** Lý do không mở được camera (null = bình thường / đang khởi động). */
    error,
    flip,
  };
}
