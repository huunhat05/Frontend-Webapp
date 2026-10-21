import { Suspense } from "react";
import { CameraScreen } from "@/screens/CameraScreen";

// Suspense: màn hình đọc useSearchParams (bắt buộc khi xuất web tĩnh).
export default function Page() {
  return (
    <Suspense>
      <CameraScreen />
    </Suspense>
  );
}
