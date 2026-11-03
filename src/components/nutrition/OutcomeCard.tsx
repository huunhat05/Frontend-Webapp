// Thẻ kết quả không thành (không thấy món / lỗi phân tích).
import { NeuButton, NeuCard } from "@/components/neu";
import { Icon, type IconName } from "@/components/icons/Icon";
import { NeuDepth, NeuTones } from "@/lib/neu";
import { Colors } from "@/lib/colors";
import { ButtonLabel } from "./MealReviewParts";

interface OutcomeAction {
  label: string;
  icon: IconName;
  onClick: () => void;
}

const PHOTO_TIPS = [
  "Chụp gần, món ăn chiếm phần lớn khung hình",
  "Đủ sáng, tránh ngược sáng và bóng che",
  "Chụp chếch từ trên xuống để thấy rõ cả đĩa",
];

const OUTCOME_ACCENT = {
  warn: {
    fg: Colors.amber700,
    bg: `linear-gradient(to bottom right, ${Colors.amber200}, ${Colors.warning})`,
  },
  error: {
    fg: Colors.danger,
    bg: `linear-gradient(to bottom right, #FCA5A5, ${Colors.error})`,
  },
};

/** Kết quả không thành (không thấy món / lỗi): lý do + mẹo + hành động tiếp. */
export function OutcomeCard({
  tone,
  icon,
  title,
  message,
  aiSaw,
  tips,
  primary,
  secondary,
}: {
  tone: "warn" | "error";
  icon: IconName;
  title: string;
  message: string;
  aiSaw?: string | null;
  tips?: boolean;
  primary: OutcomeAction;
  secondary: OutcomeAction;
}) {
  const accent = OUTCOME_ACCENT[tone];
  return (
    <NeuCard tone={NeuTones.lavenderCard} radius={24} padding="18px">
      <div className="flex items-start" style={{ gap: 12 }} role="status">
        <div
          className="flex shrink-0 items-center justify-center rounded-full"
          style={{ width: 44, height: 44, background: accent.bg }}
        >
          <Icon name={icon} size={24} color={Colors.white} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-inter text-[16px] font-bold leading-snug" style={{ color: Colors.inkSoft }}>
            {title}
          </p>
          <p
            className="whitespace-pre-line font-inter text-[13px] leading-[1.5]"
            style={{ color: Colors.ink2, marginTop: 4 }}
          >
            {message}
          </p>
        </div>
      </div>

      {aiSaw && (
        <div
          style={{
            marginTop: 14,
            padding: "10px 12px",
            borderRadius: 14,
            background: Colors.white,
            borderLeft: `3px solid ${accent.fg}`,
          }}
        >
          <p className="font-inter text-[11px] font-bold" style={{ color: accent.fg, letterSpacing: 0.3 }}>
            AI THẤY TRONG ẢNH
          </p>
          <p className="font-inter text-[13px] leading-[1.45]" style={{ color: Colors.plumDeep, marginTop: 3 }}>
            {aiSaw}
          </p>
        </div>
      )}

      {tips && (
        <div style={{ marginTop: 14 }}>
          <p className="font-inter text-[12px] font-bold" style={{ color: Colors.ink2, letterSpacing: 0.2 }}>
            MẸO CHỤP ĐỂ AI NHẬN RA MÓN
          </p>
          <ul className="flex flex-col" style={{ gap: 8, marginTop: 8 }}>
            {PHOTO_TIPS.map((t) => (
              <li key={t} className="flex items-start" style={{ gap: 8 }}>
                <span className="flex shrink-0" style={{ marginTop: 1 }}>
                  <Icon name="check_circle_rounded" size={17} color={Colors.violet500} />
                </span>
                <span className="font-inter text-[13px] leading-[1.4]" style={{ color: Colors.plumDeep }}>
                  {t}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-col" style={{ gap: 10, marginTop: 18 }}>
        <NeuButton tone="violetPink" height={50} onClick={primary.onClick}>
          <span className="inline-flex min-w-0 items-center" style={{ gap: 6 }}>
            <Icon name={primary.icon} size={20} color={Colors.white} />
            <ButtonLabel>{primary.label}</ButtonLabel>
          </span>
        </NeuButton>
        <NeuButton tone="secondaryButton" height={48} depth={NeuDepth.m} onClick={secondary.onClick}>
          <span className="inline-flex min-w-0 items-center" style={{ gap: 6 }}>
            <Icon name={secondary.icon} size={19} color={Colors.violetInk} />
            <span className="min-w-0 truncate font-baloo text-[15px] font-bold">{secondary.label}</span>
          </span>
        </NeuButton>
      </div>
    </NeuCard>
  );
}
