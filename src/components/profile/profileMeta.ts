// Icon + mô tả một dòng cho các lựa chọn trong form hồ sơ.

import type { IconName } from "@/components/icons/Icon";
import type { ActivityLevel, Goal } from "@/lib/api/models";

export const ACTIVITY_META: Record<ActivityLevel, { icon: IconName; desc: string }> = {
  SEDENTARY: { icon: "local_cafe_rounded", desc: "Ngồi nhiều, hầu như không tập thể dục" },
  LIGHT: { icon: "eco_rounded", desc: "Tập nhẹ 1–3 buổi mỗi tuần" },
  MODERATE: { icon: "directions_run_rounded", desc: "Tập vừa phải 3–5 buổi mỗi tuần" },
  ACTIVE: { icon: "bolt_rounded", desc: "Tập cường độ cao 6–7 buổi mỗi tuần" },
  VERY_ACTIVE: { icon: "whatshot_rounded", desc: "Tập nặng hằng ngày hoặc làm việc tay chân" },
};

export const GOAL_META: Record<Goal, { icon: IconName; desc: string }> = {
  LOSE: { icon: "local_fire_department_rounded", desc: "Ăn ít hơn mức tiêu hao để giảm mỡ dần dần" },
  MAINTAIN: { icon: "track_changes_rounded", desc: "Giữ cân nặng hiện tại, ăn uống cân bằng" },
  GAIN: { icon: "fitness_center_rounded", desc: "Ăn nhiều hơn mức tiêu hao để tăng cân, tăng cơ" },
};
