import { Suspense } from "react";
import { ProScreen } from "@/screens/ProScreen";

// Suspense: màn hình đọc useSearchParams (bắt buộc khi xuất web tĩnh).
export default function Page() {
  return (
    <Suspense>
      <ProScreen />
    </Suspense>
  );
}
