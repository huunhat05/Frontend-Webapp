import { Suspense } from "react";
import { VerifyOtpScreen } from "@/screens/VerifyOtpScreen";

// Suspense: màn hình đọc useSearchParams (bắt buộc khi xuất web tĩnh).
export default function Page() {
  return (
    <Suspense>
      <VerifyOtpScreen />
    </Suspense>
  );
}
