"use client";

// Tab Trang chủ — port lib/screens/main/home_screen.dart, thiết kế lại theo thứ bậc:
// "hôm nay mình thế nào & làm gì tiếp" (hero calo + macro → chụp/gợi ý) rồi mới tới
// nhiệm vụ → nhận xét AI Coach → chuỗi tuần / nước / cân nặng / tổng kết tuần → thành tích.
// Dữ liệu: GET /home (useHomeSummary) + /nutrition (hôm nay) + /nutrition/month (tháng này & trước).

import { ApiError } from "@/lib/api/client";
import { qk, queryClient, useHomeSummary } from "@/lib/query";
import { BOTTOM_NAV_SPACE } from "@/components/nav/MainShell";
import { useBreakpoint } from "@/lib/useBreakpoint";
import { HomeAppBar } from "@/components/home/HomeAppBar";
import { HomeContent } from "@/components/home/HomeContent";
import { HomeError } from "@/components/home/HomeError";
import { HOME_CSS } from "@/components/home/homeCss";

export function HomeScreen() {
  const { isWide, isDesktop } = useBreakpoint();
  const home = useHomeSummary();
  // Đang tải lại (sau khi thêm món...) vẫn giữ dữ liệu cũ, không nhấp nháy.
  const summary = home.data;

  let content: React.ReactNode;
  if (!summary && home.isError) {
    const e = home.error;
    content = (
      <HomeError
        message={e instanceof ApiError ? e.friendlyMessage : "Không tải được dữ liệu, vui lòng thử lại."}
        onRetry={() => queryClient.invalidateQueries({ queryKey: qk.home })}
      />
    );
  } else {
    // Chưa có dữ liệu → skeleton cùng khung layout.
    content = <HomeContent summary={summary ?? null} isDesktop={isDesktop} />;
  }

  return (
    <div className="min-h-dvh bg-white">
      <style>{HOME_CSS}</style>
      {/* PC: thanh bên đã có logo, chuỗi / điểm chuyển xuống cạnh lời chào. */}
      {!isDesktop && <HomeAppBar streak={summary?.streak.current} points={summary?.points.total} />}
      {content}
      {/* Mobile: chừa chỗ cho thanh nav đáy. */}
      <div style={{ height: isWide ? 40 : BOTTOM_NAV_SPACE }} aria-hidden />
    </div>
  );
}
