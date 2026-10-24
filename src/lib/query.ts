// QueryClient dùng chung + query key + hook dữ liệu — thay cho các Riverpod
// provider (profile, entitlements, home, nutrition, app status).

import { QueryClient, useQuery } from "@tanstack/react-query";
import { onMaintenance } from "./api/client";
import { appStatusApi, homeApi, nutritionApi, profileApi, reviewApi, subscriptionApi } from "./api/endpoints";
import { BENIGN_APP_STATUS, FALLBACK_PRICING, type Entitlements, type PlanPricing, type Quota } from "./api/models";
import { formatApiDate, formatApiMonth } from "./format";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Giữ cache lâu (mặc định 5 phút) để quay lại tab cũ có dữ liệu ngay.
      gcTime: 30 * 60_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export const qk = {
  appStatus: ["appStatus"] as const,
  profile: ["profile"] as const,
  entitlements: ["entitlements"] as const,
  home: ["home"] as const,
  day: (d: Date) => ["nutrition", "day", formatApiDate(d)] as const,
  dayAll: ["nutrition", "day"] as const,
  month: (m: Date) => ["nutrition", "month", formatApiMonth(m)] as const,
  monthAll: ["nutrition", "month"] as const,
  review: ["review", "me"] as const,
  frequent: ["meals", "frequent"] as const,
  plans: ["billing", "plans"] as const,
};

// API nào trả 503 "maintenance" → tải lại status để AppGate chuyển sang màn bảo trì ngay.
onMaintenance(() => void queryClient.invalidateQueries({ queryKey: qk.appStatus }));

/** Lỗi mạng khi lấy status → coi như bình thường, không chặn app. */
export const useAppStatus = () =>
  useQuery({
    queryKey: qk.appStatus,
    queryFn: () => appStatusApi.fetch().catch(() => BENIGN_APP_STATUS),
    staleTime: 60_000,
    refetchOnWindowFocus: true,
  });

export const useProfile = (enabled = true) =>
  useQuery({ queryKey: qk.profile, queryFn: profileApi.get, enabled });

export const useEntitlements = (enabled = true) =>
  useQuery({ queryKey: qk.entitlements, queryFn: subscriptionApi.entitlements, enabled });

/**
 * Giá gói theo user (có thể đang giảm lần nạp đầu). Không cache: admin bật/tắt ưu đãi thì
 * lần mở màn kế tiếp / quay lại tab là thấy giá mới. Lỗi (backend cũ) → giá niêm yết.
 */
export function usePlanPricing(enabled = true): PlanPricing {
  const { data } = useQuery({
    queryKey: qk.plans,
    queryFn: () => subscriptionApi.plans().catch(() => FALLBACK_PRICING),
    enabled,
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });
  return data ?? FALLBACK_PRICING;
}

export const useHomeSummary = (enabled = true) =>
  useQuery({ queryKey: qk.home, queryFn: () => homeApi.summary(new Date()), enabled });

export const useMyReview = (enabled = true) =>
  useQuery({ queryKey: qk.review, queryFn: reviewApi.mine, enabled, staleTime: 5 * 60_000 });

/** Món hay ăn cho thẻ "Ghi nhanh" ở trang chủ — ít đổi nên cache lâu hơn. */
export const useFrequentFoods = () =>
  useQuery({ queryKey: qk.frequent, queryFn: () => nutritionApi.frequent(6), staleTime: 5 * 60_000 });

export const useNutritionDay = (date: Date) =>
  useQuery({ queryKey: qk.day(date), queryFn: () => nutritionApi.day(date), placeholderData: (prev) => prev });

export const useNutritionMonth = (month: Date) =>
  useQuery({ queryKey: qk.month(month), queryFn: () => nutritionApi.month(month), placeholderData: (prev) => prev });

/** Tải sẵn dữ liệu các tab chính (gọi khi vào khung tab) — lần đầu mở tab không phải chờ mạng. */
export function prefetchTabData() {
  const today = new Date();
  void queryClient.prefetchQuery({ queryKey: qk.home, queryFn: () => homeApi.summary(today) });
  void queryClient.prefetchQuery({ queryKey: qk.profile, queryFn: profileApi.get });
  void queryClient.prefetchQuery({ queryKey: qk.entitlements, queryFn: subscriptionApi.entitlements });
  void queryClient.prefetchQuery({ queryKey: qk.day(today), queryFn: () => nutritionApi.day(today) });
}

/** Sau khi thêm/sửa/xoá bữa ăn: làm mới ngày đó, tháng, home và quota. */
export function invalidateNutrition(date?: Date) {
  if (date) queryClient.invalidateQueries({ queryKey: qk.day(date) });
  else queryClient.invalidateQueries({ queryKey: qk.dayAll });
  queryClient.invalidateQueries({ queryKey: qk.monthAll });
  queryClient.invalidateQueries({ queryKey: qk.home });
}

export type AiFeature = "photo" | "suggestion" | "coach";

/** Backend báo hết lượt → cập nhật quota cục bộ ngay (như markExhausted). */
export function markQuotaExhausted(feature: AiFeature) {
  queryClient.setQueryData<Entitlements>(qk.entitlements, (e) => {
    if (!e) return e;
    const exhaust = (q: Quota): Quota => ({ limit: q.limit, used: q.limit, remaining: 0 });
    if (feature === "photo") return { ...e, photoAnalysis: exhaust(e.photoAnalysis) };
    if (feature === "suggestion") return { ...e, suggestion: exhaust(e.suggestion) };
    return { ...e, coach: exhaust(e.coach) };
  });
}
