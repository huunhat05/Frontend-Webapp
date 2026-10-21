import { Suspense } from "react";
import { ProfileScreen } from "@/screens/ProfileScreen";

// Suspense: màn hình đọc useSearchParams (bắt buộc khi xuất web tĩnh).
export default function Page() {
  return (
    <Suspense>
      <ProfileScreen />
    </Suspense>
  );
}
