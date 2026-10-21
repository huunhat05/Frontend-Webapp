import type { IconName } from "@/components/icons/Icon";
import { isPro, type Entitlements } from "@/lib/api/models";

/** 1 dòng trong bảng so sánh Free / Pro (port ProFeatureRow). */
export interface ProFeatureRow {
  icon: IconName;
  title: string;
  free: string;
  pro: string;
  /** Tính năng sắp ra mắt (nhãn "Sắp có"). */
  soon?: boolean;
}

export const freeLocked = (r: ProFeatureRow) => r.free === "—";

/** Bảng so sánh — dùng hạn mức thật của backend nếu có, không thì mặc định. */
export function proFeatureRows(e?: Entitlements | null): ProFeatureRow[] {
  const free = e && !isPro(e);
  const freePhoto = free ? e.photoAnalysis.limit : 3;
  const freeSuggest = free ? e.suggestion.limit : 1;
  const freeCoach = free ? e.coach.limit : 5;
  const freeHistory = free ? e.historyDays : 30;
  const freeCoachHistory = free ? e.coachHistoryDays : 7;
  return [
    { icon: "photo_camera_rounded", title: "Chụp ảnh phân tích món", free: `${freePhoto} lần/ngày`, pro: "30 lần/ngày" },
    { icon: "restaurant_menu_rounded", title: "Gợi ý món bù dinh dưỡng", free: `${freeSuggest} lần/ngày`, pro: "20 lần/ngày" },
    { icon: "forum_rounded", title: "Hỏi AI Coach", free: `${freeCoach} tin/ngày`, pro: "20 tin/ngày" },
    { icon: "history_rounded", title: "Nhật ký & thống kê ngày", free: `${freeHistory} ngày gần nhất`, pro: "Toàn bộ lịch sử" },
    { icon: "chat_bubble_outline_rounded", title: "Lịch sử chat AI Coach", free: `${freeCoachHistory} ngày`, pro: "Toàn bộ" },
    { icon: "edit_note_rounded", title: "Ghi món thủ công, cân nặng, chấm điểm", free: "Không giới hạn", pro: "Không giới hạn" },
    { icon: "insights_rounded", title: "Thống kê tháng/quý, xu hướng cân nặng", free: "—", pro: "Có", soon: true },
    { icon: "calendar_month_rounded", title: "Thực đơn 7 ngày + danh sách đi chợ", free: "—", pro: "Có", soon: true },
    { icon: "workspace_premium_rounded", title: "Huy hiệu Pro", free: "—", pro: "Có" },
  ];
}

/** Lợi ích ngắn gọn cho paywall (4 dòng). */
export const PRO_HIGHLIGHTS: [IconName, string][] = [
  ["photo_camera_rounded", "Chụp ảnh AI 30 lần/ngày, cả bữa phụ"],
  ["forum_rounded", "AI Coach & gợi ý món thoải mái hơn"],
  ["history_rounded", "Xem lại toàn bộ lịch sử ăn uống"],
  ["insights_rounded", "Thống kê nâng cao, thực đơn 7 ngày (sắp có)"],
];
