import { Suspense } from "react";
import { HomeScreen } from "@/screens/HomeScreen";

// Suspense: màn hình đọc useSearchParams (bắt buộc khi xuất web tĩnh).
export default function Page() {
  return (
    <Suspense>
      <HomeScreen />
    </Suspense>
  );
}
