import { Suspense } from "react";
import { PaymentScreen } from "@/screens/PaymentScreen";

// Suspense: màn hình đọc useSearchParams (bắt buộc khi xuất web tĩnh).
export default function Page() {
  return (
    <Suspense>
      <PaymentScreen />
    </Suspense>
  );
}
