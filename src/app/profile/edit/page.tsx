import { Suspense } from "react";
import { ProfileEditScreen } from "@/screens/ProfileEditScreen";

// Suspense: màn hình đọc useSearchParams (bắt buộc khi xuất web tĩnh).
export default function Page() {
  return (
    <Suspense>
      <ProfileEditScreen />
    </Suspense>
  );
}
