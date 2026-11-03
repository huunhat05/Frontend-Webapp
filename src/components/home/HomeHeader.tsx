"use client";

// Header trang chủ: chuỗi / điểm và lời chào.

import { Icon, type IconName } from "@/components/icons/Icon";
import { NeuChip } from "@/components/neu";
import { formatInt } from "@/lib/format";
import { NeuTones } from "@/lib/neu";
import { Colors } from "@/lib/colors";
import { HS } from "./homeStyles";

// ── Header: chuỗi / điểm ────────────────────────────────────────────────────

function Pill({ icon, iconColor, text }: { icon: IconName; iconColor: string; text: string }) {
  return (
    <NeuChip tone={NeuTones.pastelPill} height={34} radius={17} padding="0 10px">
      <span className="flex items-center whitespace-nowrap">
        <Icon name={icon} size={16} color={iconColor} />
        <span className="font-baloo-bhai" style={{ ...HS.pill, marginLeft: 4 }}>
          {text}
        </span>
      </span>
    </NeuChip>
  );
}

export function StreakPill({ current }: { current: number }) {
  return (
    <div role="img" aria-label={`Chuỗi ${current} ngày`}>
      <Pill icon="local_fire_department_rounded" iconColor={current > 0 ? Colors.deepOrange : Colors.hint} text={`${current}`} />
    </div>
  );
}

export function PointsPill({ total }: { total: number }) {
  return (
    <div role="img" aria-label={`${total} điểm`}>
      <Pill icon="emoji_events_rounded" iconColor={Colors.violetMid} text={`${formatInt(total)} điểm`} />
    </div>
  );
}

// ── Lời chào ────────────────────────────────────────────────────────────────

/** `sub` là câu phụ theo ngữ cảnh (xem contextualGreeting). */
export function Greeting({ fullName, sub, large = false }: { fullName: string | null | undefined; sub: string; large?: boolean }) {
  // Tên gọi của người Việt là từ cuối cùng trong họ tên.
  const parts = (fullName ?? "").trim().split(/\s+/);
  const name = parts[parts.length - 1] ?? "";
  const hour = new Date().getHours();
  const hello = hour < 11 ? "Chào buổi sáng" : hour < 14 ? "Chào buổi trưa" : hour < 18 ? "Chào buổi chiều" : "Chào buổi tối";
  return (
    <div>
      <h1 className="truncate font-baloo" style={large ? HS.greetingLarge : HS.greeting}>
        {name === "" ? (
          `${hello}!`
        ) : (
          <>
            {hello},{" "}
            {/* Tên người dùng tô tím thương hiệu (#7C3AED trên trắng ≈ 5.7:1) cho cảm giác thân mật. */}
            <span style={{ color: Colors.secondary }}>{name}!</span>
          </>
        )}
      </h1>
      <p className="font-inter" style={{ marginTop: 4, ...(large ? HS.greetingSubLarge : HS.greetingSub) }}>
        {sub}
      </p>
    </div>
  );
}
