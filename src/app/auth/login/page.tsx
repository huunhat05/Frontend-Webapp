import { Suspense } from "react";
import { LoginScreen } from "@/screens/LoginScreen";

// Suspense: màn hình đọc useSearchParams (bắt buộc khi xuất web tĩnh).
export default function Page() {
  return (
    <Suspense>
      <LoginScreen />
    </Suspense>
  );
}
