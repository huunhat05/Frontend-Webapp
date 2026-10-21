import { Suspense } from "react";
import { AiCoachScreen } from "@/screens/AiCoachScreen";

// Suspense: màn hình đọc useSearchParams (bắt buộc khi xuất web tĩnh).
export default function Page() {
  return (
    <Suspense>
      <AiCoachScreen />
    </Suspense>
  );
}
