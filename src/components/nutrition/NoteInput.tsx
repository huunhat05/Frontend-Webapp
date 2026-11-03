// Ô ghi chú cho AI + chip gợi ý nhanh.
import { NeuCard, NeuChip, NeuInsetShell } from "@/components/neu";
import { Icon } from "@/components/icons/Icon";
import { NeuTones } from "@/lib/neu";
import { Colors } from "@/lib/colors";
import { MAX_NOTE_LENGTH, PURPLE_GRADIENT } from "./mealReviewShared";

/** Gợi ý chạm nhanh cho ghi chú — chạm lần nữa để bỏ. */
const NOTE_HINTS = ["Ăn một nửa", "Phần lớn", "Ít đường", "Không đường", "Chiên/rán", "Thêm trứng"];

function noteParts(note: string) {
  return note
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
}

function toggleHint(note: string, hint: string): string {
  const parts = noteParts(note);
  const i = parts.findIndex((p) => p.toLowerCase() === hint.toLowerCase());
  if (i >= 0) parts.splice(i, 1);
  else parts.push(hint);
  return parts.join(", ").slice(0, MAX_NOTE_LENGTH);
}

export function NoteInput({
  note,
  onNote,
  onAnalyze,
}: {
  note: string;
  onNote: (v: string) => void;
  onAnalyze: () => void;
}) {
  const noteLines = 3;
  const shellHeight = 14 * 1.35 * noteLines + 40;
  const picked = new Set(noteParts(note).map((p) => p.toLowerCase()));
  const length = Array.from(note).length;
  return (
    <NeuCard tone={NeuTones.lavenderCard} radius={24} padding="16px 16px 18px">
      <style>{`.snaf-note::placeholder{color:${Colors.lavenderHint};opacity:1}`}</style>
      <div className="flex items-center" style={{ gap: 10 }}>
        <div
          className="flex shrink-0 items-center justify-center rounded-full"
          style={{ width: 34, height: 34, background: PURPLE_GRADIENT }}
        >
          <Icon name="edit_note_rounded" size={20} color={Colors.white} />
        </div>
        <label
          htmlFor="snaf-note"
          className="min-w-0 flex-1 font-inter text-[15px] font-bold"
          style={{ color: Colors.inkSoft }}
        >
          Ghi chú cho AI
        </label>
        <span
          className="font-inter text-[11px] font-semibold"
          style={{
            color: "#7C6F99",
            padding: "3px 9px",
            borderRadius: 999,
            background: "#E9E1F7",
          }}
        >
          Không bắt buộc
        </span>
      </div>
      <p className="font-inter text-[12.5px] leading-[1.45]" style={{ color: Colors.ink2, marginTop: 8 }}>
        Ghi những gì ảnh không thể hiện: khẩu phần, cách chế biến, lượng đường, nguyên liệu bị che…
      </p>

      <div className="flex flex-wrap" style={{ gap: 8, marginTop: 12 }} role="group" aria-label="Gợi ý ghi chú">
        {NOTE_HINTS.map((hint) => {
          const on = picked.has(hint.toLowerCase());
          return (
            <NeuChip
              key={hint}
              selected={on}
              padding="7px 12px"
              onClick={() => onNote(toggleHint(note, hint))}
              label={hint}
            >
              <span
                className="inline-flex items-center font-inter text-[12.5px] font-semibold"
                style={{
                  gap: 4,
                  color: on ? Colors.violetDeeper : Colors.plumText,
                }}
              >
                <Icon
                  name={on ? "check_rounded" : "add_rounded"}
                  size={14}
                  color={on ? Colors.violetInk : Colors.lavenderMuted}
                />
                {hint}
              </span>
            </NeuChip>
          );
        })}
      </div>

      <div className="relative" style={{ marginTop: 14 }}>
        <NeuInsetShell main height={shellHeight} radius={18} padding="12px 14px 26px">
          <textarea
            id="snaf-note"
            value={note}
            onChange={(e) => onNote(e.target.value)}
            onKeyDown={(e) => {
              // textInputAction: done → Enter gửi phân tích (Shift+Enter xuống dòng).
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                onAnalyze();
              }
            }}
            rows={noteLines}
            maxLength={MAX_NOTE_LENGTH}
            enterKeyHint="go"
            placeholder="VD: tô đặc biệt thêm bò viên, ăn một nửa, trà sữa 50% đường…"
            className="snaf-note block h-full w-full resize-none bg-transparent font-inter text-[14px] outline-none"
            style={{
              lineHeight: 1.35,
              color: Colors.inkSoft,
              caretColor: Colors.violetMid,
            }}
          />
        </NeuInsetShell>
        <span
          className="pointer-events-none absolute font-inter text-[11px]"
          style={{
            right: 14,
            bottom: 9,
            color: length >= MAX_NOTE_LENGTH ? Colors.danger : Colors.plumFaint,
          }}
        >
          {length}/{MAX_NOTE_LENGTH}
        </span>
      </div>
    </NeuCard>
  );
}
