import { Suspense } from "react";
import { ProfileSetupScreen } from "@/screens/ProfileSetupScreen";

// Suspense: màn hình đọc useSearchParams (bắt buộc khi xuất web tĩnh).
export default function Page() {
  return (
    <Suspense>
      <ProfileSetupScreen />
    </Suspense>
  );
}
