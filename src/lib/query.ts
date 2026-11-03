// QueryClient dùng chung + query key + hook dữ liệu — thay cho các Riverpod
// provider (profile, entitlements, home, nutrition, app status).

import { QueryClient, queryOptions, useQuery } from "@tanstack/react-query";
import { onMaintenance } from "./api/client";
import { appStatusApi, homeApi, nutritionApi, profileApi, reviewApi, subscriptionApi } from "./api/endpoints";
import { BENIGN_APP_STATUS, FALLBACK_PRICING, type AppReview, type Entitlements, type HealthProfile, type PlanPricing, type Quota } from "./api/models";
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
  homeAll: ["home"] as const,
  home: (d: Date) => ["home", formatApiDate(d)] as const,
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

// ── queryOptions: nguồn duy nhất cho key + queryFn + cấu hình (hook, prefetch, fetchQuery dùng chung) ──

/** Lỗi mạng khi lấy status → coi như bình thường, không chặn app. */
export const appStatusOptions = () =>
  queryOptions({
    queryKey: qk.appStatus,
    queryFn: () => appStatusApi.fetch().catch(() => BENIGN_APP_STATUS),
    staleTime: 60_000,
    refetchOnWindowFocus: true,
  });

export const profileOptions = () => queryOptions({ queryKey: qk.profile, queryFn: profileApi.get });

export const entitlementsOptions = () =>
  queryOptions({ queryKey: qk.entitlements, queryFn: subscriptionApi.entitlements });

/** Giá gói: không cache; lỗi (backend cũ) → giá niêm yết. */
export const plansOptions = () =>
  queryOptions({
    queryKey: qk.plans,
    queryFn: () => subscriptionApi.plans().catch(() => FALLBACK_PRICING),
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });

export const homeOptions = (today: Date = new Date()) =>
  queryOptions({ queryKey: qk.home(today), queryFn: () => homeApi.summary(today) });

export const reviewOptions = () =>
  queryOptions({ queryKey: qk.review, queryFn: reviewApi.mine, staleTime: 5 * 60_000 });

/** Món hay ăn cho thẻ "Ghi nhanh" ở trang chủ — ít đổi nên cache lâu hơn. */
export const frequentOptions = () =>
  queryOptions({ queryKey: qk.frequent, queryFn: () => nutritionApi.frequent(6), staleTime: 5 * 60_000 });

export const dayOptions = (date: Date) =>
  queryOptions({ queryKey: qk.day(date), queryFn: () => nutritionApi.day(date), placeholderData: (prev) => prev });

export const monthOptions = (month: Date) =>
  queryOptions({ queryKey: qk.month(month), queryFn: () => nutritionApi.month(month), placeholderData: (prev) => prev });

// ── Hook ──

export const useAppStatus = () => useQuery(appStatusOptions());

export const useProfile = (enabled = true) => useQuery({ ...profileOptions(), enabled });

export const useEntitlements = (enabled = true) => useQuery({ ...entitlementsOptions(), enabled });

/**
 * Giá gói theo user (có thể đang giảm lần nạp đầu). Không cache: admin bật/tắt ưu đãi thì
 * lần mở màn kế tiếp / quay lại tab là thấy giá mới.
 */
export function usePlanPricing(enabled = true): PlanPricing {
  const { data } = useQuery({ ...plansOptions(), enabled });
  return data ?? FALLBACK_PRICING;
}

export const useHomeSummary = (enabled = true) => useQuery({ ...homeOptions(), enabled });

export const useMyReview = (enabled = true) => useQuery({ ...reviewOptions(), enabled });

export const useFrequentFoods = () => useQuery(frequentOptions());

export const useNutritionDay = (date: Date) => useQuery(dayOptions(date));

export const useNutritionMonth = (month: Date) => useQuery(monthOptions(month));

/** Tải sẵn dữ liệu các tab chính (gọi khi vào khung tab) — lần đầu mở tab không phải chờ mạng. */
export function prefetchTabData() {
  const today = new Date();
  void queryClient.prefetchQuery(homeOptions(today));
  void queryClient.prefetchQuery(profileOptions());
  void queryClient.prefetchQuery(entitlementsOptions());
  void queryClient.prefetchQuery(dayOptions(today));
}

/** Tải sẵn một ngày (ngày liền kề ở màn Stats). */
export const prefetchDay = (date: Date) => void queryClient.prefetchQuery(dayOptions(date));

// ── Helper cache: component/store không tự dựng key ──

/**
 * Sau khi thêm/sửa/xoá bữa ăn: làm mới ngày đó (hoặc mọi ngày), tháng, home.
 * Promise chỉ chờ phần ngày (như refreshNutritionDay cũ) để sheet đóng ngay khi ngày đã về;
 * tháng + home làm mới ngầm.
 */
export function invalidateNutrition(date?: Date): Promise<void> {
  const day = queryClient.invalidateQueries({ queryKey: date ? qk.day(date) : qk.dayAll });
  void queryClient.invalidateQueries({ queryKey: qk.monthAll });
  void queryClient.invalidateQueries({ queryKey: qk.homeAll });
  return day;
}

/** Đánh dấu ngày là stale nhưng chưa tải lại: quay lại ngày đã xem thì hiện cache, tải ngầm khi mount. */
export const markDayStale = (date: Date) =>
  void queryClient.invalidateQueries({ queryKey: qk.day(date), refetchType: "none" });

export const invalidateMonth = (month: Date) => queryClient.invalidateQueries({ queryKey: qk.month(month) });
export const invalidateMonthAll = () => queryClient.invalidateQueries({ queryKey: qk.monthAll });
export const invalidateHome = () => queryClient.invalidateQueries({ queryKey: qk.homeAll });
export const invalidateProfile = () => queryClient.invalidateQueries({ queryKey: qk.profile });
export const invalidateEntitlements = () => queryClient.invalidateQueries({ queryKey: qk.entitlements });
export const invalidateFrequent = () => queryClient.invalidateQueries({ queryKey: qk.frequent });
export const invalidatePlans = () => queryClient.invalidateQueries({ queryKey: qk.plans });

export const setProfileCache = (profile: HealthProfile) => queryClient.setQueryData(qk.profile, profile);

/** Tải lại quota ngay (bỏ qua staleTime) — sau thanh toán thành công. */
export const refetchEntitlements = () => queryClient.fetchQuery({ ...entitlementsOptions(), staleTime: 0 });

/** Đánh giá của mình: undefined = chưa có trong cache. */
export const getReviewCache = () => queryClient.getQueryData<AppReview | null>(qk.review);
export const fetchReview = () => queryClient.fetchQuery({ queryKey: qk.review, queryFn: reviewApi.mine });
export async function setReviewCache(review: AppReview) {
  await queryClient.cancelQueries({ queryKey: qk.review });
  queryClient.setQueryData(qk.review, review);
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
