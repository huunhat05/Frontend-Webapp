"use client";

// Các widget con của màn camera (port các _Xxx private của camera_screen.dart).

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { NeuButton, NeuCard, NeuChip, NeuIconButton } from "@/components/neu";
import { Icon } from "@/components/icons/Icon";
import { showPaywall } from "@/components/pro/Paywall";
import { useEntitlements } from "@/lib/query";
import { isPro, quotaExhausted } from "@/lib/api/models";
import { NeuTones } from "@/lib/neu";
import { Ring } from "./Ring";
import { Colors } from "@/lib/colors";

export const PASTEL_GRADIENT = `linear-gradient(to bottom right, ${Colors.violet400}, ${Colors.indigo400}, ${Colors.fuchsia300})`;

export function GradientCircle({ size, children }: { size: number; children: React.ReactNode }) {
  return (
    <div className="flex shrink-0 items-center justify-center rounded-full" style={{ width: size, height: size, background: PASTEL_GRADIENT }}>
      {children}
    </div>
  );
}

export function LoadingPlaceholder() {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center">
      <GradientCircle size={80}>
        <Ring size={36} color={Colors.indigo400} stroke={2.5} track="rgba(255,255,255,0.38)" />
      </GradientCircle>
      <p className="font-inter text-[14px]" style={{ color: Colors.ink2, marginTop: 16 }}>
        Đang khởi động camera...
      </p>
    </div>
  );
}

/** Web: thay live camera bằng chọn ảnh từ máy (mobile / camera lỗi). */
export function WebUploadPlaceholder({ onPick, message }: { onPick: () => void; message?: string | null }) {
  return (
    <div className="absolute inset-0 flex overflow-y-auto" style={{ padding: "16px 20px" }}>
      <NeuCard padding="28px 24px 24px" className="m-auto w-fit max-w-full">
        <div className="flex flex-col items-center">
          <GradientCircle size={80}>
            <Icon name="upload_rounded" size={36} color={Colors.white} />
          </GradientCircle>
          <p className="font-inter text-[14px]" style={{ color: Colors.ink2, marginTop: 16 }}>
            Tải ảnh món ăn lên
          </p>
          <p className="text-center font-inter text-[13px]" style={{ lineHeight: 1.5, color: Colors.ink2, marginTop: 8 }}>
            {message ?? "Chọn một ảnh món ăn từ máy tính hoặc thiết bị của bạn để AI phân tích dinh dưỡng."}
          </p>
          <div style={{ marginTop: 20 }}>
            <NeuIconButton label="Chọn ảnh từ thư viện" tone="violet" size={56} onClick={onPick}>
              <Icon name="photo_library_rounded" size={26} color={Colors.white} />
            </NeuIconButton>
          </div>
        </div>
      </NeuCard>
    </div>
  );
}

/** PC: ô tải ảnh chiếm cả khung — nút chính có nhãn, webcam là lựa chọn phụ. */
export function DesktopUploadPanel({
  message,
  busy,
  onPick,
  onUseWebcam,
}: {
  message: string | null;
  busy: boolean;
  onPick: () => void;
  onUseWebcam: (() => void) | null;
}) {
  return (
    <div className="absolute inset-0 flex overflow-y-auto" style={{ padding: 32 }}>
      <div className="m-auto flex w-full flex-col items-center" style={{ maxWidth: 460 }}>
        <GradientCircle size={96}>
          <Icon name="add_photo_alternate_rounded" size={44} color={Colors.white} />
        </GradientCircle>
        <h2 className="text-center font-baloo text-[24px] font-bold" style={{ color: Colors.inkSoft, lineHeight: 1.2, marginTop: 20 }}>
          Chọn ảnh món ăn
        </h2>
        <p className="text-center font-inter text-[14px]" style={{ color: Colors.ink2, lineHeight: 1.5, marginTop: 6 }}>
          {message ?? "Ảnh JPG hoặc PNG chụp rõ món ăn, đủ sáng và thấy trọn đĩa sẽ cho kết quả chính xác hơn."}
        </p>
        <div style={{ marginTop: 24, width: 240 }}>
          <NeuButton tone="violet" height={52} onClick={busy ? undefined : onPick}>
            <Icon name="upload_rounded" size={20} />
            <span className="font-baloo text-[16px] font-bold">Chọn ảnh từ máy</span>
          </NeuButton>
        </div>
        {onUseWebcam && (
          <button
            type="button"
            onClick={onUseWebcam}
            disabled={busy}
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-4 font-inter text-[14px] font-semibold hover:bg-black/[0.04] disabled:opacity-40"
            style={{ color: Colors.violet700, marginTop: 10 }}
          >
            <Icon name="videocam_outlined" size={18} />
            Dùng webcam
          </button>
        )}
      </div>
    </div>
  );
}

/** Nút tròn tuỳ chọn (Thư viện / Lật camera). */
export function OptionButton({
  icon,
  label,
  onClick,
}: {
  icon: "photo_library_rounded" | "cameraswitch_rounded";
  label: string;
  onClick: () => void;
}) {
  return (
    <NeuIconButton label={label} tone="violet" size={52} onClick={onClick}>
      <Icon name={icon} size={24} color={Colors.white} />
    </NeuIconButton>
  );
}

/** Nút shutter lớn ở giữa. */
export function ShutterButton({ busy, onClick }: { busy: boolean; onClick: () => void }) {
  return (
    <div style={{ opacity: busy ? 0.5 : 1, transition: "opacity 150ms" }}>
      <NeuIconButton label="Chụp ảnh" tone="violet" size={76} depth={6} onClick={busy ? undefined : onClick}>
        <Icon name="camera_alt_rounded" size={30} color={Colors.white} />
      </NeuIconButton>
    </div>
  );
}

/** Nút lớn ở khung fallback (chọn ảnh từ máy). */
export function WebPickButton({ busy, onClick }: { busy: boolean; onClick: () => void }) {
  return (
    <div style={{ opacity: busy ? 0.5 : 1, transition: "opacity 150ms" }}>
      <NeuIconButton label="Chọn ảnh từ thư viện" tone="violet" size={76} depth={6} onClick={busy ? undefined : onClick}>
        <Icon name="photo_library_rounded" size={30} color={Colors.white} />
      </NeuIconButton>
    </div>
  );
}

/** Nút hành động trong chế độ review (X hủy / ✓ xác nhận). */
export function ReviewActionButton({
  icon,
  primary,
  label,
  onClick,
}: {
  icon: "close_rounded" | "check_rounded";
  primary: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <NeuIconButton label={label} tone={primary ? "violet" : "mainWhite"} size={64} depth={6} onClick={onClick}>
      <Icon name={icon} size={28} color={primary ? Colors.white : Colors.inkSoft} />
    </NeuIconButton>
  );
}

/** 4 góc khung chữ L bo tròn, nét gradient pastel trải trên toàn vùng. */
export function CornerBrackets() {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const gid = useId().replace(/:/g, "");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const ARM = 28;
  const R = 12;
  const MARGIN = 20;
  const { w, h } = size;
  const corners = [
    { x: MARGIN, y: MARGIN, hd: 1, vd: 1 },
    { x: w - MARGIN, y: MARGIN, hd: -1, vd: 1 },
    { x: MARGIN, y: h - MARGIN, hd: 1, vd: -1 },
    { x: w - MARGIN, y: h - MARGIN, hd: -1, vd: -1 },
  ];

  return (
    <div ref={ref} className="pointer-events-none absolute inset-0" aria-hidden>
      {w > 0 && (
        <svg width={w} height={h} className="absolute inset-0">
          <defs>
            <linearGradient id={gid} gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={w} y2={h}>
              <stop offset="0" stopColor={Colors.violet400} />
              <stop offset="0.5" stopColor={Colors.indigo400} />
              <stop offset="1" stopColor={Colors.fuchsia300} />
            </linearGradient>
          </defs>
          {corners.map((c, i) => (
            <path
              key={i}
              d={`M ${c.x + c.hd * ARM} ${c.y} L ${c.x + c.hd * R} ${c.y} Q ${c.x} ${c.y} ${c.x} ${c.y + c.vd * R} L ${c.x} ${c.y + c.vd * ARM}`}
              fill="none"
              stroke={`url(#${gid})`}
              strokeWidth={4}
              strokeLinecap="round"
            />
          ))}
        </svg>
      )}
    </div>
  );
}

/** "Còn x/y lượt AI" cho gói Free — bấm để xem gói Pro. Pro thì ẩn. */
export function PhotoQuotaChip() {
  const router = useRouter();
  const { data: e } = useEntitlements();
  if (!e || isPro(e)) return null;
  const q = e.photoAnalysis;
  const out = quotaExhausted(q);
  return (
    <NeuChip
      tone={NeuTones.dayChip}
      onClick={() => showPaywall(out ? "photoLimit" : "general", router.push)}
      selected={false}
      height={36}
      radius={18}
      padding="0 12px"
      label={`Còn ${q.remaining} trên ${q.limit} lượt phân tích AI hôm nay`}
    >
      <span className="flex items-center" style={{ gap: 6 }}>
        <Icon name={out ? "lock_rounded" : "auto_awesome_rounded"} size={15} color={out ? Colors.danger : Colors.secondary} />
        <span className="font-inter text-[12px] font-bold" style={{ color: out ? Colors.danger : Colors.inkSoft }}>
          {q.remaining}/{q.limit} lượt AI
        </span>
      </span>
    </NeuChip>
  );
}

/** Video hiển thị luồng camera, phủ đầy khung (cover). */
export function LiveVideo({ stream, videoRef }: { stream: MediaStream; videoRef: React.RefObject<HTMLVideoElement | null> }) {
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.srcObject = stream;
    v.play().catch(() => {});
  }, [stream, videoRef]);
  return <video ref={videoRef} autoPlay playsInline muted aria-label="Xem trước camera" className="absolute inset-0 h-full w-full object-cover" />;
}
