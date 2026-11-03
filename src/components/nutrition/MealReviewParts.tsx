// Các khối UI nhỏ dùng chung của màn xác nhận ảnh / kết quả phân tích.
import { motion } from "motion/react";
import { NeuButton, NeuIconButton } from "@/components/neu";
import { Icon, type IconName } from "@/components/icons/Icon";
import { Ring } from "@/components/camera/Ring";
import { Colors, Alpha } from "@/lib/colors";
import { CARD_GRADIENT } from "./mealReviewShared";

/** Nhãn nút 1 dòng: tự thu nhỏ thay vì xuống dòng. */
export function ButtonLabel({ children }: { children: React.ReactNode }) {
  return <span className="min-w-0 truncate whitespace-nowrap font-baloo text-[16px] font-bold">{children}</span>;
}

/** Header màn xác nhận ảnh (mobile): nút lùi = chụp lại. */
export function ReviewHeader({ onBack, title, subtitle }: { onBack: () => void; title: string; subtitle: string }) {
  return (
    <div className="flex items-center" style={{ gap: 12 }}>
      <NeuIconButton size={44} label="Quay lại" onClick={onBack}>
        <Icon name="arrow_back_rounded" size={22} color={Colors.inkSoft} />
      </NeuIconButton>
      <div className="min-w-0 flex-1">
        <h1 className="font-baloo text-[20px] font-bold leading-tight" style={{ color: Colors.inkSoft }}>
          {title}
        </h1>
        <p className="font-inter text-[12px]" style={{ color: Colors.ink2 }}>
          {subtitle}
        </p>
      </div>
    </div>
  );
}

/** Ảnh lớn có viền gradient; khi phân tích: phủ mờ + vệt quét sáng chạy dọc. */
export interface HeroBadge {
  text: string;
  icon: IconName;
  color: string;
  bg: string;
}

export function PhotoHero({
  url,
  analyzing,
  aspect,
  badge,
}: {
  url: string;
  analyzing: boolean;
  aspect: string;
  badge?: HeroBadge | null;
}) {
  return (
    <div
      className="relative w-full"
      style={{
        aspectRatio: aspect,
        padding: 3,
        borderRadius: 28,
        background: CARD_GRADIENT,
        boxShadow: "-6px -6px 14px rgba(255,255,255,0.9), 8px 10px 22px rgba(124,58,237,0.18)",
      }}
    >
      <div className="relative h-full w-full overflow-hidden" style={{ borderRadius: 25, background: "#EDE7F6" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt="Ảnh món ăn" className="h-full w-full object-cover" />
        {badge && (
          <span
            className="absolute inline-flex items-center font-inter text-[12px] font-bold"
            style={{
              left: 12,
              top: 12,
              gap: 5,
              padding: "6px 11px",
              borderRadius: 999,
              background: badge.bg,
              color: badge.color,
              boxShadow: `0 2px 8px ${Alpha.black12}`,
            }}
          >
            <Icon name={badge.icon} size={15} color={badge.color} />
            {badge.text}
          </span>
        )}
        {analyzing && (
          <>
            <div className="absolute inset-0" style={{ background: "rgba(43,36,64,0.28)" }} />
            <motion.div
              aria-hidden
              className="absolute inset-x-0"
              style={{
                height: "38%",
                background: "linear-gradient(to bottom, rgba(167,139,250,0) 0%, rgba(196,181,253,0.5) 100%)",
                borderBottom: `2px solid ${Alpha.white95}`,
                boxShadow: "0 10px 18px -6px rgba(196,181,253,0.9)",
              }}
              initial={{ top: "-38%" }}
              animate={{ top: "100%" }}
              transition={{
                duration: 1.8,
                ease: "easeInOut",
                repeat: Infinity,
                repeatDelay: 0.2,
              }}
            />
            <div className="absolute inset-x-0 bottom-3.5 flex justify-center">
              <span
                className="inline-flex items-center font-inter text-[12.5px] font-semibold"
                style={{
                  gap: 8,
                  padding: "7px 14px",
                  borderRadius: 999,
                  background: "rgba(255,255,255,0.92)",
                  color: Colors.violetInk,
                }}
              >
                <Ring size={14} color={Colors.secondary} stroke={2} />
                AI đang phân tích
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/** Nút Chụp lại + Phân tích. */
export function ReviewActions({ onAnalyze, onRetake }: { onAnalyze: () => void; onRetake: () => void }) {
  return (
    <div className="flex" style={{ gap: 12 }}>
      <div className="min-w-0" style={{ flex: 2 }}>
        <NeuButton tone="secondaryButton" height={52} onClick={onRetake}>
          <span className="inline-flex min-w-0 items-center" style={{ gap: 6 }}>
            <Icon name="photo_camera_rounded" size={20} color={Colors.violetInk} />
            <ButtonLabel>Chụp lại</ButtonLabel>
          </span>
        </NeuButton>
      </div>
      <div className="min-w-0" style={{ flex: 3 }}>
        <NeuButton tone="violetPink" height={52} onClick={onAnalyze}>
          <span className="inline-flex min-w-0 items-center" style={{ gap: 6 }}>
            <Icon name="auto_awesome_rounded" size={20} color={Colors.white} />
            <ButtonLabel>Phân tích</ButtonLabel>
          </span>
        </NeuButton>
      </div>
    </div>
  );
}
