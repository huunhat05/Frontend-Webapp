import { Suspense } from "react";
import { MaintenanceScreen } from "@/screens/MaintenanceScreen";

// Suspense: màn hình đọc useSearchParams (bắt buộc khi xuất web tĩnh).
export default function Page() {
  return (
    <Suspense>
      <MaintenanceScreen />
    </Suspense>
  );
}
