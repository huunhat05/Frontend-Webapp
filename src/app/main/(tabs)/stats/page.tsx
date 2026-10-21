import { Suspense } from "react";
import { StatsScreen } from "@/screens/StatsScreen";

// Suspense: màn hình đọc useSearchParams (bắt buộc khi xuất web tĩnh).
export default function Page() {
  return (
    <Suspense>
      <StatsScreen />
    </Suspense>
  );
}
