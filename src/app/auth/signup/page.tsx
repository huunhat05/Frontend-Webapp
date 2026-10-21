import { Suspense } from "react";
import { SignupScreen } from "@/screens/SignupScreen";

// Suspense: màn hình đọc useSearchParams (bắt buộc khi xuất web tĩnh).
export default function Page() {
  return (
    <Suspense>
      <SignupScreen />
    </Suspense>
  );
}
