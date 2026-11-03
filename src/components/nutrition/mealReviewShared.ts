// Hằng số, kiểu và hàm thuần dùng chung cho màn kết quả phân tích bữa ăn.
import type { ApiError } from "@/lib/api/client";
import type { FoodAnalysisItem, MealItemInput, MealType } from "@/lib/api/models";
import { Colors } from "@/lib/colors";

export const CARD_GRADIENT = "linear-gradient(to bottom right, #E9D5FF, #FBCFE8)";
export const PURPLE_GRADIENT = `linear-gradient(to bottom right, ${Colors.violet400}, ${Colors.indigo400})`;
export const YELLOW_GRADIENT = `linear-gradient(to right, #FCD34D, ${Colors.amber400})`;
export const GREEN_GRADIENT = `linear-gradient(to right, ${Colors.emerald400}, ${Colors.green500})`;
export const MAX_NOTE_LENGTH = 200;

/** Suy ra loại bữa mặc định theo giờ local hiện tại. */
export function defaultMealType(now: Date): MealType {
  const hour = now.getHours();
  if (hour < 10) return "BREAKFAST";
  if (hour < 14) return "LUNCH";
  if (hour < 17) return "SNACK";
  return "DINNER";
}

export interface EditableItem {
  id: string;
  name: string;
  quantity: number | null;
  unit: string | null;
  calories: number;
  proteinG: number;
  fatG: number;
  carbsG: number;
}

export const fromAnalysis = (item: FoodAnalysisItem, index: number): EditableItem => ({
  id: `ai_${index}`,
  name: item.name,
  quantity: item.quantity,
  unit: item.unit,
  calories: item.calories,
  proteinG: item.proteinG,
  fatG: item.fatG,
  carbsG: item.carbsG,
});

export const toInput = (i: EditableItem): MealItemInput => ({
  name: i.name,
  quantity: i.quantity,
  unit: i.unit,
  calories: i.calories,
  proteinG: i.proteinG,
  fatG: i.fatG,
  carbsG: i.carbsG,
});

export const fmtNum = (v: number) => (Number.isInteger(v) ? v.toFixed(0) : String(v));

export type Status = "input" | "analyzing" | "error" | "noFood" | "success";

/** Thông báo lỗi thân thiện theo mã lỗi backend. */
export function friendlyErrorMessage(e: ApiError): string {
  switch (e.code) {
    case "ai_daily_limit_exceeded":
      return "Bạn đã dùng hết lượt phân tích AI hôm nay.\nLượt mới có lúc 0h, hoặc nâng cấp Pro để chụp tiếp ngay.";
    case "invalid_image":
      return "Ảnh không hợp lệ. Vui lòng chụp lại ảnh khác\n(JPEG/PNG/WEBP, tối đa 8MB).";
    case "ai_not_configured":
      return "Tính năng phân tích AI hiện chưa khả dụng.\nVui lòng thử lại sau.";
    case "ai_analysis_failed":
      return "AI không thể phân tích ảnh này.\nVui lòng thử lại.";
    case "network_timeout":
      return "Kết nối quá hạn — việc phân tích có thể mất một chút thời gian.\nVui lòng thử lại.";
    case "network_error":
      return "Không thể kết nối máy chủ, kiểm tra mạng và thử lại.";
    default:
      return e.friendlyMessage;
  }
}

export const formatDmy = (d: Date) =>
  `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
