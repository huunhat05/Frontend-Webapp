// Barrel: kiểu dữ liệu + parser JSON backend, chia theo domain trong ./models/.
export * from "./models/profile";
export * from "./models/billing";
export * from "./models/nutrition";
export * from "./models/home";
export * from "./models/coach";
export * from "./models/app";
export type { Macros } from "./models/common";
export { EMPTY_MACROS } from "./models/common";
