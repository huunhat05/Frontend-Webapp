// Định dạng ngày/số dùng chung (tương đương intl DateFormat + formatVnd).

const pad = (n: number) => String(n).padStart(2, "0");

/** yyyy-MM-dd theo giờ máy. */
export const formatApiDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** yyyy-MM theo giờ máy. */
export const formatApiMonth = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;

/** "yyyy-MM-dd" → Date (giờ máy, 00:00). */
export function parseApiDate(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

export const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

export const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

/** 69000 → "69.000đ" */
export function formatVnd(amount: number): string {
  return `${Math.round(amount).toLocaleString("de-DE")}đ`;
}

/** Số nguyên có dấu chấm ngăn cách hàng nghìn: 1234 → "1.234". */
export const formatInt = (n: number) => Math.round(n).toLocaleString("de-DE");
