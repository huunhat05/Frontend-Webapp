import { Suspense } from "react";
import { NutritionResultScreen } from "@/screens/NutritionResultScreen";

// Suspense: màn hình đọc useSearchParams (bắt buộc khi xuất web tĩnh).
export default function Page() {
  return (
    <Suspense>
      <NutritionResultScreen />
    </Suspense>
  );
}
