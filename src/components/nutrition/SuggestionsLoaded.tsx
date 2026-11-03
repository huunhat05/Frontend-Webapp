// Nội dung gợi ý đã tải: tóm tắt, macro còn thiếu, danh sách món.
import { NeuButton, NeuCard } from "@/components/neu";
import { Icon } from "@/components/icons/Icon";
import type { Macros, NutritionSuggestion, SuggestionsResult } from "@/lib/api/models";
import { NeuDepth } from "@/lib/neu";
import { Colors } from "@/lib/colors";

const f0 = (v: number) => v.toFixed(0);

export function SuggestionsLoaded({
  result,
  added,
  addingAny,
  onAdd,
  onMore,
}: {
  result: SuggestionsResult;
  added: Set<string>;
  addingAny: boolean;
  onAdd: (s: NutritionSuggestion) => void;
  onMore: () => void;
}) {
  const r: Macros = result.remaining;
  return (
    <div>
      {result.summary && (
        <div className="flex" style={{ gap: 10, padding: "12px 14px", borderRadius: 16, background: "#F5F0FD" }}>
          <span className="flex shrink-0" style={{ marginTop: 1 }}>
            <Icon name="lightbulb_rounded" size={18} color={Colors.violet500} />
          </span>
          <p className="font-inter" style={{ fontSize: 13, color: Colors.plumDeep, lineHeight: 1.45 }}>
            {result.summary}
          </p>
        </div>
      )}

      <p
        className="font-inter"
        style={{ marginTop: 16, fontSize: 12, fontWeight: 700, color: Colors.ink2, letterSpacing: 0.2 }}
      >
        CÒN THIẾU TRONG NGÀY
      </p>
      <div className="grid grid-cols-4" style={{ gap: 8, marginTop: 8 }}>
        <MacroTile label="Calo" value={f0(r.calories)} unit="kcal" color={Colors.secondary} bg={Colors.violetMacroBg} />
        <MacroTile label="Đạm" value={f0(r.proteinG)} unit="g" color={Colors.amber600} bg="#FEF3E2" />
        <MacroTile label="Béo" value={f0(r.fatG)} unit="g" color={Colors.yellow600} bg="#FEF9DC" />
        <MacroTile label="Bột" value={f0(r.carbsG)} unit="g" color={Colors.green600} bg="#E8F8EE" />
      </div>

      <div className="flex items-baseline" style={{ marginTop: 20, marginBottom: 10 }}>
        <p
          className="min-w-0 flex-1 font-inter"
          style={{ fontSize: 12, fontWeight: 700, color: Colors.ink2, letterSpacing: 0.2 }}
        >
          MÓN GỢI Ý
        </p>
        {result.suggestions.length > 0 && (
          <span className="font-inter" style={{ fontSize: 12, color: Colors.ink2 }}>
            {result.suggestions.length} món
          </span>
        )}
      </div>
      {result.suggestions.length === 0 ? (
        <div className="flex flex-col items-center" style={{ padding: "20px 0" }}>
          <Icon name="check_circle_outline_rounded" size={36} color={Colors.green600} />
          <p className="font-inter" style={{ marginTop: 8, fontSize: 13, fontWeight: 600, color: Colors.inkSoft }}>
            Không cần ăn thêm cho bữa này
          </p>
        </div>
      ) : (
        <div className="flex flex-col" style={{ gap: 12 }}>
          {result.suggestions.map((s, i) => (
            <SuggestionCard
              key={`${s.name}-${i}`}
              suggestion={s}
              added={added.has(s.name)}
              loading={addingAny}
              onAdd={() => onAdd(s)}
            />
          ))}
        </div>
      )}

      <div style={{ marginTop: 18 }}>
        <NeuButton tone="secondaryButton" height={48} onClick={onMore}>
          <span className="inline-flex items-center" style={{ gap: 6 }}>
            <Icon name="refresh_rounded" size={19} color={Colors.violetInk} />
            <span className="font-baloo" style={{ fontSize: 15, fontWeight: 700, color: Colors.inkSoft }}>
              Gợi ý khác
            </span>
          </span>
        </NeuButton>
      </div>
      <p className="text-center font-inter" style={{ marginTop: 8, fontSize: 11.5, color: Colors.ink2 }}>
        Còn {result.remainingToday} lượt gợi ý AI hôm nay
      </p>
    </div>
  );
}

function MacroTile({
  label,
  value,
  unit,
  color,
  bg,
}: {
  label: string;
  value: string;
  unit: string;
  color: string;
  bg: string;
}) {
  return (
    <div
      className="flex min-w-0 flex-col items-center"
      style={{ padding: "10px 4px 9px", borderRadius: 14, background: bg }}
    >
      <span
        className="max-w-full truncate font-inter"
        style={{ fontSize: 15, fontWeight: 800, color: Colors.inkSoft, lineHeight: 1.2 }}
      >
        {value}
        <span style={{ fontSize: 10.5, fontWeight: 600, color: Colors.ink2 }}> {unit}</span>
      </span>
      <span className="font-inter" style={{ marginTop: 3, fontSize: 11, fontWeight: 600, color }}>
        {label}
      </span>
    </div>
  );
}

const fmtNum = (v: number) => (Number.isInteger(v) ? v.toFixed(0) : String(v));

function MacroPill({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <span
      className="inline-flex items-center font-inter"
      style={{
        gap: 4,
        fontSize: 11.5,
        fontWeight: 600,
        color: Colors.plumText,
        padding: "3px 8px",
        borderRadius: 999,
        background: "#F4F1F8",
      }}
    >
      <span className="block rounded-full" style={{ width: 6, height: 6, background: color }} />
      {label} {f0(value)}g
    </span>
  );
}

function SuggestionCard({
  suggestion: s,
  added,
  loading,
  onAdd,
}: {
  suggestion: NutritionSuggestion;
  added: boolean;
  loading: boolean;
  onAdd: () => void;
}) {
  const qty = s.quantity != null ? `${fmtNum(s.quantity)}${s.unit != null ? ` ${s.unit}` : ""}` : (s.unit ?? "");
  return (
    <NeuCard radius={20} depth={NeuDepth.m} padding="14px 14px 14px">
      <div className="flex items-start" style={{ gap: 10 }}>
        <div className="min-w-0 flex-1">
          <p
            className="font-inter"
            style={{ fontSize: 14.5, fontWeight: 700, color: Colors.inkSoft, lineHeight: 1.35 }}
          >
            {s.name}
          </p>
          {qty && (
            <p className="font-inter" style={{ marginTop: 2, fontSize: 12, color: Colors.ink2 }}>
              {qty}
            </p>
          )}
        </div>
        <span
          className="shrink-0 font-inter"
          style={{
            fontSize: 12.5,
            fontWeight: 800,
            color: Colors.violet700,
            padding: "4px 10px",
            borderRadius: 999,
            background: Colors.violetMacroBg,
          }}
        >
          {f0(s.calories)} kcal
        </span>
      </div>
      <div className="flex flex-wrap" style={{ gap: 6, marginTop: 10 }}>
        <MacroPill label="Đạm" value={s.proteinG} color={Colors.amber600} />
        <MacroPill label="Béo" value={s.fatG} color="#EAB308" />
        <MacroPill label="Bột" value={s.carbsG} color={Colors.green600} />
      </div>
      {s.reason && (
        <p className="font-inter" style={{ marginTop: 10, fontSize: 12.5, color: "#57506A", lineHeight: 1.45 }}>
          {s.reason}
        </p>
      )}
      <div style={{ marginTop: 12 }}>
        <NeuButton
          tone={added ? "success" : "violetPink"}
          height={42}
          depth={NeuDepth.m}
          loading={loading && !added}
          onClick={added ? undefined : onAdd}
        >
          <span className="inline-flex items-center" style={{ gap: 6 }}>
            <Icon name={added ? "check_rounded" : "add_rounded"} size={18} color={Colors.white} />
            <span className="font-baloo" style={{ fontSize: 14, fontWeight: 700 }}>
              {added ? "Đã thêm vào nhật ký" : "Thêm vào nhật ký"}
            </span>
          </span>
        </NeuButton>
      </div>
    </NeuCard>
  );
}
