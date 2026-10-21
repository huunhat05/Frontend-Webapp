import { Suspense } from "react";
import { CheckoutScreen } from "@/screens/CheckoutScreen";

// Suspense: màn hình đọc useSearchParams (bắt buộc khi xuất web tĩnh).
export default function Page() {
  return (
    <Suspense>
      <CheckoutScreen />
    </Suspense>
  );
}
