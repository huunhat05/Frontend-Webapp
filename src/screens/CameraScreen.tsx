"use client";

// Port camera_screen.dart (nhánh web): xem trước camera trực tiếp bằng
// getUserMedia, shutter, lật camera, chọn ảnh từ máy, chế độ xem lại ảnh, bố
// cục PC (ô tải ảnh trước, webcam là lựa chọn phụ). Ảnh đã chọn đi qua
// useCapture sang màn kết quả (Flutter dùng `extra`).

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import { NeuButton, NeuIconButton } from "@/components/neu";
import { Icon } from "@/components/icons/Icon";
import { DesktopFrame, PageHeader } from "@/components/nav/MainShell";
import { toast } from "@/components/Toast";
import {
  CornerBrackets,
  DesktopUploadPanel,
  LiveVideo,
  LoadingPlaceholder,
  OptionButton,
  PhotoQuotaChip,
  ReviewActionButton,
  ShutterButton,
  WebPickButton,
  WebUploadPlaceholder,
} from "@/components/camera/CameraParts";
import { useCamera } from "@/components/camera/useCamera";
import { captureVideoFrame, resizeImageForUpload } from "@/lib/image/resize";
import { NeuRadius, NeuTones } from "@/lib/neu";
import { Routes } from "@/lib/routes";
import { canGoBack } from "@/lib/navHistory";
import { useBreakpoint } from "@/lib/useBreakpoint";
import { useCapture } from "@/stores/capture";
import { Colors } from "@/lib/colors";

// Số màn camera đang mount: tránh xoá ảnh nhầm khi StrictMode mount/unmount/mount.
let activeCameras = 0;

export function CameraScreen() {
  const router = useRouter();
  const params = useSearchParams();
  const from = params.get("from");
  const { isDesktop, width } = useBreakpoint();

  const review = useCapture((s) => s.url);
  const setCapture = useCapture((s) => s.setCapture);
  const clearCapture = useCapture((s) => s.clearCapture);

  const [busy, setBusy] = useState(false);
  // Web trên PC: mở trang là ô tải ảnh, KHÔNG tự xin quyền webcam.
  const [webcamRequested, setWebcamRequested] = useState(false);
  const uploadFirst = isDesktop && !webcamRequested;

  const live = width > 0 && !uploadFirst && !review;
  const { stream, error: fallback, flip } = useCamera(live);

  const videoRef = useRef<HTMLVideoElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // Vào màn: ảnh còn trong store (quay lại từ "Chụp lại") → hiện lại chế độ xem
  // lại. Rời màn mà không bấm ✓ → bỏ ảnh.
  useEffect(() => {
    activeCameras++;
    useCapture.getState().setConfirmed(false);
    return () => {
      activeCameras--;
      setTimeout(() => {
        if (activeCameras === 0 && !useCapture.getState().confirmed) useCapture.getState().clearCapture();
      }, 0);
    };
  }, []);

  // Mở bằng push → back; vào thẳng bằng link (không có gì để back) → replace(from).
  const close = () => {
    if (from && canGoBack()) router.back();
    else router.replace(from ?? Routes.mainHome);
  };

  const takePicture = async () => {
    const video = videoRef.current;
    if (!video || busy) return;
    setBusy(true);
    try {
      navigator.vibrate?.(10);
      const blob = await captureVideoFrame(video);
      if (!blob) throw new Error("no frame");
      setCapture(blob);
    } catch {
      toast.error("Không chụp được ảnh, vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  };

  const pickFromGallery = () => {
    if (busy) return;
    fileRef.current?.click();
  };

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    try {
      // Thu nhỏ ngay lúc chọn (≤1280px, JPEG 82%, bỏ EXIF) để upload nhanh.
      setCapture(await resizeImageForUpload(file));
    } catch {
      toast.error("Không mở được thư viện ảnh, vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  };

  const confirmReview = () => {
    if (!review) return;
    useCapture.getState().setConfirmed(true);
    router.push(Routes.mainNutrition);
  };

  const showUpload = !review && (uploadFirst || fallback != null);

  // ── Nội dung khung ngắm ──────────────────────────────────────────────────
  const preview = (() => {
    if (fallback != null) return <WebUploadPlaceholder onPick={pickFromGallery} message={fallback} />;
    if (stream) return <LiveVideo stream={stream} videoRef={videoRef} />;
    return <LoadingPlaceholder />;
  })();

  const fileInput = (
    <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFile} aria-label="Chọn ảnh từ thư viện" />
  );

  const fade = {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    transition: { duration: 0.25, ease: [0.215, 0.61, 0.355, 1] as [number, number, number, number] },
  };

  // ── Bố cục PC ────────────────────────────────────────────────────────────
  if (isDesktop) {
    let stage: React.ReactNode;
    if (review) {
      // eslint-disable-next-line @next/next/no-img-element
      stage = <img src={review} alt="Ảnh món ăn đã chọn" className="absolute inset-0 h-full w-full object-contain" />;
    } else if (showUpload) {
      stage = (
        <DesktopUploadPanel
          message={fallback}
          busy={busy}
          onPick={pickFromGallery}
          onUseWebcam={uploadFirst ? () => setWebcamRequested(true) : null}
        />
      );
    } else {
      stage = (
        <>
          {preview}
          <CornerBrackets />
        </>
      );
    }

    let actions: React.ReactNode = null;
    if (review) {
      actions = (
        <div className="flex items-center justify-center" style={{ gap: 16 }}>
          <div style={{ width: 190 }}>
            <NeuButton tone="secondaryButton" height={52} onClick={busy ? undefined : clearCapture}>
              <span className="font-baloo text-[16px] font-bold">Chọn ảnh khác</span>
            </NeuButton>
          </div>
          <div style={{ width: 250 }}>
            <NeuButton tone="violet" height={52} onClick={confirmReview}>
              <Icon name="auto_awesome_rounded" size={20} />
              <span className="font-baloo text-[16px] font-bold">Phân tích món ăn</span>
            </NeuButton>
          </div>
        </div>
      );
    } else if (!showUpload) {
      actions = (
        <div className="flex items-center justify-center" style={{ gap: 56 }}>
          <OptionButton icon="photo_library_rounded" label="Chọn ảnh từ thư viện" onClick={pickFromGallery} />
          <ShutterButton busy={busy} onClick={takePicture} />
          <OptionButton icon="cameraswitch_rounded" label="Đổi camera" onClick={flip} />
        </div>
      );
    }

    return (
      <DesktopFrame navIndex={2}>
        <motion.div className="flex h-dvh flex-col bg-white" {...fade}>
          <PageHeader
            title="Chụp món ăn"
            subtitle="Tải ảnh món ăn lên, AI sẽ ước tính calo và các chất dinh dưỡng."
            actions={<PhotoQuotaChip />}
            className="px-8 pb-5 pt-7"
          />
          <div className="mx-auto flex min-h-0 w-full flex-1 justify-center" style={{ maxWidth: 900 + 64 }}>
            <div className="w-full min-w-0 px-8">
              <div
                className="relative h-full min-h-[240px] overflow-hidden"
                style={{ borderRadius: NeuRadius.card, background: NeuTones.mainWhite.base }}
              >
                {stage}
              </div>
            </div>
          </div>
          <div style={{ padding: `${showUpload ? 16 : 24}px 0` }}>{actions}</div>
          {fileInput}
        </motion.div>
      </DesktopFrame>
    );
  }

  // ── Bố cục mobile / tablet ───────────────────────────────────────────────
  return (
    <DesktopFrame navIndex={2}>
      <motion.div
        className="flex h-dvh flex-col"
        style={{ background: "#F7F7F8", paddingTop: "env(safe-area-inset-top)", paddingBottom: "env(safe-area-inset-bottom)" }}
        {...fade}
      >
        <div className="mx-auto flex min-h-0 w-full flex-1 flex-col" style={{ maxWidth: 640 }}>
          {/* Top bar */}
          <div className="px-2 py-3">
            <div className="relative flex items-center justify-center" style={{ height: 47 }}>
              <span className="font-inter text-[18px] font-bold" style={{ color: Colors.inkSoft }}>
                Snaf
              </span>
              <div className="absolute left-4 top-1/2 -translate-y-1/2">
                <PhotoQuotaChip />
              </div>
              <div className="absolute right-4 top-0">
                <NeuIconButton label="Đóng" size={44} onClick={close}>
                  <Icon name="close_rounded" size={24} color={Colors.inkSoft} />
                </NeuIconButton>
              </div>
            </div>
          </div>

          {/* Vùng ngắm */}
          <div className="min-h-0 flex-1 px-4">
            <div className="relative h-full overflow-hidden" style={{ borderRadius: 24, background: "#EDEDF0" }}>
              {review ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={review} alt="Ảnh món ăn đã chọn" className="absolute inset-0 h-full w-full object-contain" />
              ) : (
                preview
              )}
              {!review && fallback == null && <CornerBrackets />}
            </div>
          </div>

          {/* Bottom bar */}
          <div style={{ padding: "28px 20px" }}>
            {review ? (
              <div className="flex items-center justify-evenly">
                <ReviewActionButton icon="close_rounded" primary={false} label="Chọn ảnh khác" onClick={clearCapture} />
                <ReviewActionButton icon="check_rounded" primary label="Dùng ảnh này" onClick={confirmReview} />
              </div>
            ) : fallback != null ? (
              <div className="flex justify-center">
                <WebPickButton busy={busy} onClick={pickFromGallery} />
              </div>
            ) : (
              <div className="flex items-center justify-evenly">
                <OptionButton icon="photo_library_rounded" label="Chọn ảnh từ thư viện" onClick={pickFromGallery} />
                <ShutterButton busy={busy} onClick={takePicture} />
                <OptionButton icon="cameraswitch_rounded" label="Đổi camera" onClick={flip} />
              </div>
            )}
          </div>
        </div>
        {fileInput}
      </motion.div>
    </DesktopFrame>
  );
}
