"use client";

// Sheet "Đánh giá Snaf": 5 sao → (tuỳ số sao) chọn nhanh điều thích / chưa ổn
// + ô góp ý → gửi PUT /reviews/me. Mỗi tài khoản 1 đánh giá, gửi lại là sửa.
//
//   showReviewSheet({ mode: "profile" })  mở từ Hồ sơ (điền sẵn đánh giá cũ)
//   showReviewSheet({ mode: "prompt" })   tự mời sau khoảnh khắc tích cực (có "Để sau")

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { NeuButton, NeuChip, NeuInsetShell } from "@/components/neu";
import { Icon } from "@/components/icons/Icon";
import { TextButton } from "@/components/overlay/NeuDialogShell";
import { showSheet } from "@/components/overlay/overlay";
import { toast } from "@/components/Toast";
import { errorMessage } from "@/lib/api/client";
import { reviewApi } from "@/lib/api/endpoints";
import type { AppReview } from "@/lib/api/models";
import { APP_VERSION } from "@/lib/appInfo";
import { qk, queryClient } from "@/lib/query";
import { AttachmentGrid, useReviewAttachments } from "./ReviewImages";
import { markPrompted, markReviewed, reviewPromptEmail } from "@/lib/reviewPrompt";
import { Colors } from "@/lib/colors";

const MAX_COMMENT = 1000;

const RATING_LABEL = ["", "Rất tệ", "Chưa tốt", "Tạm ổn", "Tốt", "Tuyệt vời!"];
const RATING_COLOR = ["", Colors.danger, Colors.orange700, Colors.yellow700, Colors.green700, Colors.green700];

const LIKES = ["AI nhận diện chuẩn", "Dễ dùng", "Giao diện đẹp", "AI Coach hữu ích", "Theo dõi tiện"];
const ISSUES = ["AI nhận diện sai món", "Calo chưa chính xác", "App chậm", "Khó dùng", "Thiếu món Việt", "Giá Pro cao"];

const SEP = " — ";

/** Ghép lựa chọn nhanh + góp ý thành 1 comment (backend chỉ có 1 trường). */
const joinComment = (tags: string[], text: string) => [tags.join(", "), text.trim()].filter(Boolean).join(SEP).slice(0, MAX_COMMENT);

/** Tách ngược comment cũ → lựa chọn nhanh (nếu khớp danh sách) + phần góp ý còn lại. */
function splitComment(comment: string | null): { tags: string[]; text: string } {
  if (!comment) return { tags: [], text: "" };
  const i = comment.indexOf(SEP);
  const head = i >= 0 ? comment.slice(0, i) : comment;
  const parts = head.split(", ");
  const known = new Set([...LIKES, ...ISSUES]);
  if (!parts.every((t) => known.has(t))) return { tags: [], text: comment };
  return { tags: parts, text: i >= 0 ? comment.slice(i + SEP.length) : "" };
}

export type ReviewSheetMode = "profile" | "prompt";

export function showReviewSheet({ mode }: { mode: ReviewSheetMode }): Promise<void> {
  if (mode === "prompt") markPrompted();
  return showSheet<void>((close) => <ReviewSheet mode={mode} onClose={() => close()} />, {
    bare: true,
    inShell: true,
  }).then(() => undefined);
}

export function ReviewSheet({ mode, onClose }: { mode: ReviewSheetMode; onClose: () => void }) {
  // Đánh giá cũ: lấy từ cache nếu Hồ sơ đã tải, không thì gọi API.
  const cached = queryClient.getQueryData<AppReview | null>(qk.review);
  const [existing, setExisting] = useState<AppReview | null | undefined>(cached);
  const [rating, setRating] = useState(cached?.rating ?? 0);
  const [tags, setTags] = useState<string[]>(() => splitComment(cached?.comment ?? null).tags);
  const [comment, setComment] = useState(() => splitComment(cached?.comment ?? null).text);
  const attach = useReviewAttachments(cached?.images ?? []);
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState<number | null>(null);
  const alive = useRef(true);
  // Người dùng đã chạm sao/chip/gõ trước khi đánh giá cũ tải xong → không đè.
  const touched = useRef(false);

  useEffect(() => {
    alive.current = true;
    if (cached === undefined) {
      const email = reviewPromptEmail();
      queryClient
        .fetchQuery({ queryKey: qk.review, queryFn: reviewApi.mine })
        .then((r) => {
          if (!alive.current) return;
          setExisting(r);
          if (r) {
            markReviewed(email);
            if (touched.current) return;
            const prev = splitComment(r.comment);
            setRating(r.rating);
            setTags(prev.tags);
            setComment(prev.text);
            attach.reset(r.images);
          }
        })
        .catch(() => alive.current && setExisting(null));
    }
    return () => {
      alive.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const positive = rating >= 4;
  const options = positive ? LIKES : ISSUES;

  const pickRating = (v: number) => {
    touched.current = true;
    // Đổi nhóm tích cực ↔ tiêu cực thì bỏ các lựa chọn nhanh của nhóm cũ.
    if (v >= 4 !== rating >= 4) setTags([]);
    setRating(v);
  };

  const toggleTag = (t: string) => {
    touched.current = true;
    setTags((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));
  };

  const loadingExisting = existing === undefined;

  const submit = async () => {
    if (!rating || sending || loadingExisting || attach.uploading) return;
    setSending(true);
    const text = joinComment(tags, comment);
    const email = reviewPromptEmail();
    try {
      const r = await reviewApi.submit(rating, text, APP_VERSION, attach.keys);
      // Đã đăng xuất / đổi tài khoản trong lúc gửi → không ghi cache, cờ của người khác.
      if (reviewPromptEmail() !== email) return;
      await queryClient.cancelQueries({ queryKey: qk.review });
      queryClient.setQueryData(qk.review, r ?? { rating, comment: text || null, images: [], updatedAt: null });
      markReviewed(email);
      if (alive.current) setDone(rating);
      else toast.success("Cảm ơn bạn đã đánh giá Snaf!");
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      if (alive.current) setSending(false);
    }
  };

  const editing = !!existing;
  const title = done ? "Cảm ơn bạn!" : editing ? "Đánh giá của bạn" : "Bạn thấy Snaf thế nào?";
  const subtitle = done
    ? "Đánh giá đã được gửi"
    : editing
      ? `Bạn đã chấm ${existing.rating}★ · sửa bất cứ lúc nào`
      : "Chưa tới 10 giây — giúp Snaf tốt hơn mỗi ngày";
  // Chừa chỗ cho phần lựa chọn nhanh ghép phía trước — tổng không vượt 1000.
  const tagsPrefix = tags.length ? tags.join(", ").length + SEP.length : 0;
  const commentMax = MAX_COMMENT - tagsPrefix;

  return (
    <div
      className="flex min-h-0 flex-col overflow-hidden"
      style={{
        background: `linear-gradient(to bottom, #FFF8EC 0%, ${Colors.white} 150px)`,
        borderRadius: "28px 28px 0 0",
        maxHeight: "88dvh",
        paddingBottom: "calc(16px + var(--sheet-bottom-inset, env(safe-area-inset-bottom)))",
      }}
    >
      <style>{`.snaf-review::placeholder{color:${Colors.lavenderHint};opacity:1}`}</style>
      <div style={{ padding: "12px 20px 0" }}>
        <div className="flex justify-center" style={{ marginBottom: 14 }}>
          <span className="block" style={{ width: 40, height: 4, borderRadius: 2, background: "#E7DCC8" }} />
        </div>
        <div className="flex items-center" style={{ gap: 12 }}>
          <div
            className="flex shrink-0 items-center justify-center rounded-full"
            style={{
              width: 40,
              height: 40,
              background: done ? `linear-gradient(to bottom right, ${Colors.emerald400}, ${Colors.emerald600})` : `linear-gradient(to bottom right, ${Colors.amber400}, ${Colors.orange500})`,
            }}
          >
            <Icon name={done ? "check_rounded" : "rate_review_rounded"} size={21} color={Colors.white} />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-baloo" style={{ fontSize: 19, fontWeight: 700, color: Colors.inkSoft, lineHeight: 1.25 }}>
              {title}
            </h2>
            <p className="font-inter" style={{ fontSize: 12, color: Colors.ink2 }}>
              {subtitle}
            </p>
          </div>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain" style={{ padding: "8px 20px 4px" }}>
        {done ? (
          <Thanks rating={done} onClose={onClose} />
        ) : (
          <>
            <StarPicker value={rating} onChange={pickRating} loading={loadingExisting} />

            <AnimatePresence initial={false}>
              {rating > 0 && (
                <motion.div
                  key="feedback"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2, ease: "easeOut" }}
                >
                  <p className="font-inter text-[14px] font-bold" style={{ color: Colors.inkSoft, marginTop: 6 }}>
                    {positive ? "Bạn thích điều gì nhất?" : "Điều gì chưa ổn?"}
                  </p>
                  <div className="flex flex-wrap" style={{ gap: 8, marginTop: 10 }} role="group" aria-label="Chọn nhanh">
                    {options.map((t) => {
                      const on = tags.includes(t);
                      return (
                        <NeuChip key={t} selected={on} padding="7px 12px" onClick={() => toggleTag(t)} label={t}>
                          <span
                            className="inline-flex items-center font-inter text-[12.5px] font-semibold"
                            style={{ gap: 4, color: on ? Colors.violetDeeper : Colors.plumText }}
                          >
                            <Icon name={on ? "check_rounded" : "add_rounded"} size={14} color={on ? Colors.violetInk : Colors.lavenderMuted} />
                            {t}
                          </span>
                        </NeuChip>
                      );
                    })}
                  </div>

                  <label
                    htmlFor="snaf-review"
                    className="block font-inter text-[13px] font-semibold"
                    style={{ color: Colors.ink2, marginTop: 16 }}
                  >
                    Góp ý thêm <span style={{ fontWeight: 500, color: Colors.plumFaint }}>(không bắt buộc)</span>
                  </label>
                  <div className="relative" style={{ marginTop: 8 }}>
                    <NeuInsetShell main height={112} radius={18} padding="12px 14px 26px">
                      <textarea
                        id="snaf-review"
                        value={comment}
                        onChange={(e) => {
                          touched.current = true;
                          setComment(e.target.value);
                        }}
                        rows={3}
                        maxLength={commentMax}
                        placeholder={
                          positive
                            ? "Điều gì giúp bạn duy trì thói quen ăn uống?"
                            : "Kể bọn mình nghe chuyện gì đã xảy ra để sửa nhanh nhất…"
                        }
                        className="snaf-review block h-full w-full resize-none bg-transparent font-inter text-[14px] outline-none"
                        style={{ lineHeight: 1.4, color: Colors.inkSoft, caretColor: Colors.violetMid }}
                      />
                    </NeuInsetShell>
                    <span
                      className="pointer-events-none absolute font-inter text-[11px]"
                      style={{ right: 14, bottom: 9, color: comment.length >= commentMax ? Colors.danger : Colors.plumFaint }}
                    >
                      {comment.length}/{commentMax}
                    </span>
                  </div>

                  <AttachmentGrid
                    items={attach.items}
                    hint={
                      positive
                        ? "Ảnh chỉ đội Snaf xem, không công khai."
                        : "Ảnh chụp màn hình lỗi giúp bọn mình sửa nhanh hơn. Chỉ đội Snaf xem, không công khai."
                    }
                    onAdd={(files) => {
                      touched.current = true;
                      attach.add(files);
                    }}
                    onRemove={(id) => {
                      touched.current = true;
                      attach.remove(id);
                    }}
                    onRetry={attach.retry}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}
      </div>

      {!done && (
        <div style={{ padding: "12px 20px 0" }}>
          <NeuButton onClick={rating && !loadingExisting && !attach.uploading ? () => void submit() : undefined} loading={sending} tone="violetPink" height={52}>
            <span className="font-baloo text-[16px] font-bold">
              {attach.uploading ? "Đang tải ảnh lên…" : editing ? "Cập nhật đánh giá" : "Gửi đánh giá"}
            </span>
          </NeuButton>
          {attach.failed > 0 && !attach.uploading && (
            <p role="alert" className="text-center font-inter text-[12px]" style={{ color: Colors.danger, marginTop: 8 }}>
              {attach.failed} ảnh chưa tải lên được — bấm “Thử lại” trên ảnh hoặc xoá đi, ảnh lỗi sẽ không được gửi.
            </p>
          )}
          {mode === "prompt" && !editing && (
            <TextButton className="mt-1 w-full" color={Colors.ink2} onClick={onClose}>
              Để sau
            </TextButton>
          )}
        </div>
      )}
    </div>
  );
}

/** 5 sao dạng radiogroup: chạm/kéo chọn, phím ←/→ đổi sao. Nhãn cao cố định → không giật bố cục. */
function StarPicker({ value, onChange, loading }: { value: number; onChange: (v: number) => void; loading: boolean }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: React.KeyboardEvent) => {
    const step = e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = Math.min(5, Math.max(1, (value || 0) + step));
    onChange(next);
    refs.current[next - 1]?.focus();
  };
  return (
    <div className="flex flex-col items-center" style={{ padding: "14px 0 10px" }}>
      <div
        role="radiogroup"
        aria-label="Số sao"
        aria-busy={loading}
        className="flex"
        style={{ gap: 6, opacity: loading ? 0.5 : 1, transition: "opacity 150ms" }}
        onKeyDown={onKey}
      >
        {[1, 2, 3, 4, 5].map((v) => {
          const on = v <= value;
          return (
            <motion.button
              key={v}
              ref={(el) => {
                refs.current[v - 1] = el;
              }}
              type="button"
              role="radio"
              aria-checked={v === value}
              aria-label={`${v} sao – ${RATING_LABEL[v]}`}
              tabIndex={v === (value || 1) ? 0 : -1}
              onClick={() => onChange(v)}
              whileTap={{ scale: 0.86 }}
              className="flex cursor-pointer items-center justify-center rounded-full"
              style={{ width: 52, height: 52 }}
            >
              <motion.span
                className="flex"
                initial={false}
                animate={{ scale: on ? 1 : 0.9 }}
                transition={{ type: "spring", stiffness: 500, damping: 18, delay: on ? (v - 1) * 0.03 : 0 }}
                style={{ filter: on ? "drop-shadow(0 3px 6px rgba(245,158,11,0.35))" : "none" }}
              >
                <Icon name={on ? "star_rounded" : "star_outline_rounded"} size={44} color={on ? Colors.warning : Colors.starOff} />
              </motion.span>
            </motion.button>
          );
        })}
      </div>
      <p
        aria-live="polite"
        className="font-baloo"
        style={{ height: 24, marginTop: 4, fontSize: 16, fontWeight: 700, color: value ? RATING_COLOR[value] : Colors.plumFaint }}
      >
        {value ? RATING_LABEL[value] : "Chạm vào sao để chấm điểm"}
      </p>
    </div>
  );
}

function Thanks({ rating, onClose }: { rating: number; onClose: () => void }) {
  return (
    <div className="flex flex-col items-center text-center" style={{ padding: "20px 4px 4px" }}>
      <div className="flex" style={{ gap: 4 }} aria-label={`${rating} sao`}>
        {[1, 2, 3, 4, 5].map((v) => (
          <motion.span
            key={v}
            className="flex"
            initial={{ scale: 0.4, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 420, damping: 16, delay: v * 0.05 }}
          >
            <Icon name={v <= rating ? "star_rounded" : "star_outline_rounded"} size={30} color={v <= rating ? Colors.warning : Colors.starOff} />
          </motion.span>
        ))}
      </div>
      <p className="font-inter text-[14px] leading-[1.5]" style={{ color: Colors.ink2, marginTop: 14, maxWidth: 300 }}>
        {rating >= 4
          ? "Đánh giá của bạn tiếp thêm động lực cho đội Snaf. Chúc bạn ăn ngon, sống khoẻ!"
          : "Bọn mình sẽ đọc kỹ góp ý của bạn để cải thiện Snaf. Bạn có thể sửa đánh giá trong Hồ sơ bất cứ lúc nào."}
      </p>
      <div className="w-full" style={{ marginTop: 20 }}>
        <NeuButton onClick={onClose} tone="violetPink" height={52}>
          <span className="font-baloo text-[16px] font-bold">Đóng</span>
        </NeuButton>
      </div>
    </div>
  );
}
