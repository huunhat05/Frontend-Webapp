import { Suspense } from "react";
import { PaymentSuccessScreen } from "@/screens/PaymentSuccessScreen";

// Suspense: màn hình đọc useSearchParams (bắt buộc khi xuất web tĩnh).
export default function Page() {
  return (
    <Suspense>
      <PaymentSuccessScreen />
    </Suspense>
  );
}
