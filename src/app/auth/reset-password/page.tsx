import { Suspense } from "react";
import { ResetPasswordScreen } from "@/screens/ResetPasswordScreen";

// Suspense: màn hình đọc useSearchParams (bắt buộc khi xuất web tĩnh).
export default function Page() {
  return (
    <Suspense>
      <ResetPasswordScreen />
    </Suspense>
  );
}
