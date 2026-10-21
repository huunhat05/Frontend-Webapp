import { Suspense } from "react";
import { ForgotPasswordScreen } from "@/screens/ForgotPasswordScreen";

// Suspense: màn hình đọc useSearchParams (bắt buộc khi xuất web tĩnh).
export default function Page() {
  return (
    <Suspense>
      <ForgotPasswordScreen />
    </Suspense>
  );
}
