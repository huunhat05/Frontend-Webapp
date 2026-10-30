// Chống lưu trùng bữa ăn (port meal_save_operation.dart). Mất response rồi bấm
// lưu lại với CÙNG nội dung → gửi lại cùng Idempotency-Key, backend trả lại bữa
// đã ghi thay vì ghi lần hai. Đổi nội dung / đổi tài khoản → key mới. Lưu xong
// thì bỏ key, nên cố ý thêm lại cùng món (ghi nhanh, gợi ý) vẫn ra bản ghi mới.

import { useState } from "react";
import { tokenStorage } from "./api/tokens";

function newKey() {
  // getRandomValues chạy cả khi không phải secure context (khác randomUUID).
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export type MealSave = <T>(payload: unknown, write: (idempotencyKey: string) => Promise<T>) => Promise<T>;

export function createMealSave(): MealSave {
  let last: { payload: string; key: string } | null = null;
  return async (payload, write) => {
    const encoded = JSON.stringify([tokenStorage.accountId(), payload]);
    if (last?.payload !== encoded) last = { payload: encoded, key: newKey() };
    const op = last;
    const result = await write(op.key);
    if (last === op) last = null;
    return result;
  };
}

/** Một MealSave sống theo component. */
export function useMealSave(): MealSave {
  return useState(createMealSave)[0];
}
