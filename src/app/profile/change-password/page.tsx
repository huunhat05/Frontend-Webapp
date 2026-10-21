import { Suspense } from "react";
import { ChangePasswordScreen } from "@/screens/ChangePasswordScreen";

// Suspense: màn hình đọc useSearchParams (bắt buộc khi xuất web tĩnh).
export default function Page() {
  return (
    <Suspense>
      <ChangePasswordScreen />
    </Suspense>
  );
}
