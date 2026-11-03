// Trạng thái app (bảo trì/cập nhật/thông báo) và đánh giá app.
import { num, str, strOrNull, bool, arr, type Json } from "./common";

export interface AppStatus {
  maintenance: { active: boolean; message: string | null; allowLogin: boolean };
  update: {
    hasUpdate: boolean;
    forceUpdate: boolean;
    latestVersion: string;
    title: string;
    description: string;
    updateUrl: string;
  } | null;
  announcement: {
    hasAnnouncement: boolean;
    id: string | null;
    title: string | null;
    message: string | null;
    actionUrl: string | null;
  };
}

export const BENIGN_APP_STATUS: AppStatus = {
  maintenance: { active: false, message: null, allowLogin: false },
  update: null,
  announcement: { hasAnnouncement: false, id: null, title: null, message: null, actionUrl: null },
};

export const parseAppStatus = (j: Json): AppStatus => {
  if (!j) return BENIGN_APP_STATUS;
  const m = j.maintenance ?? {};
  const a = j.announcement ?? {};
  return {
    maintenance: { active: bool(m.active), message: strOrNull(m.message), allowLogin: bool(m.allowLogin) },
    update: j.update
      ? {
          hasUpdate: bool(j.update.hasUpdate),
          forceUpdate: bool(j.update.forceUpdate),
          latestVersion: str(j.update.latestVersion),
          title: str(j.update.title),
          description: str(j.update.description),
          updateUrl: str(j.update.updateUrl),
        }
      : null,
    announcement: {
      hasAnnouncement: bool(a.hasAnnouncement),
      id: strOrNull(a.id),
      title: strOrNull(a.title),
      message: strOrNull(a.message),
      actionUrl: strOrNull(a.actionUrl),
    },
  };
};

// ── Đánh giá app ────────────────────────────────────────────────────────────

export interface ReviewImage {
  key: string;
  /** URL xem có chữ ký (hết hạn ~60 phút); null khi server chưa bật lưu ảnh. */
  url: string | null;
}

export interface AppReview {
  rating: number;
  comment: string | null;
  images: ReviewImage[];
  updatedAt: string | null;
}

const parseReviewImage = (j: Json): ReviewImage | null =>
  j && typeof j.key === "string" ? { key: j.key, url: strOrNull(j.url) } : null;

/** GET /reviews/me trả result = null khi chưa đánh giá. */
export const parseReview = (j: Json): AppReview | null => {
  if (!j || typeof j.rating !== "number") return null;
  return {
    rating: num(j.rating),
    comment: strOrNull(j.comment),
    images: arr(j.images).map(parseReviewImage).filter((x): x is ReviewImage => x !== null),
    updatedAt: strOrNull(j.updatedAt),
  };
};

export { parseReviewImage };
