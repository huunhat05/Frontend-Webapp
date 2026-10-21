import { qk, queryClient } from "@/lib/query";

/**
 * NutritionDayNotifier.refreshSelectedDate: tải lại ngày [date] (chờ xong), đồng
 * thời làm mới tháng + home (điểm, nhiệm vụ, chuỗi ngày tính lại). Giống
 * invalidateNutrition(date) nhưng trả Promise để sheet đóng sau khi dữ liệu về.
 */
export async function refreshNutritionDay(date: Date): Promise<void> {
  const day = queryClient.invalidateQueries({ queryKey: qk.day(date) });
  void queryClient.invalidateQueries({ queryKey: qk.monthAll });
  void queryClient.invalidateQueries({ queryKey: qk.home });
  await day;
}
