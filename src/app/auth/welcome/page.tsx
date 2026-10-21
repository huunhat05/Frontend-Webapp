import { Suspense } from "react";
import { WelcomeScreen } from "@/screens/WelcomeScreen";

// Suspense: màn hình đọc useSearchParams (bắt buộc khi xuất web tĩnh).
export default function Page() {
  return (
    <Suspense>
      <WelcomeScreen />
    </Suspense>
  );
}
