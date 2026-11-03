"use client";

// Sheet "Gợi ý món còn thiếu" — port lib/widgets/nutrition/suggestions_sheet.dart.
//
// API (tương đương Dart `showSuggestionsSheet(context, {required DateTime date})`):
//
//   showSuggestionsSheet({ date, navigate }): Promise<void>
//     - date:     ngày cần gợi ý (Date, giờ máy). Giống tham số `date` của Dart.
//     - navigate: router.push của trang gọi. Dart dùng `context.push` / `showPaywall(context, ...)`,
//                 web không có BuildContext nên truyền hàm điều hướng vào
//                 (dùng cho nút "Hoàn thiện hồ sơ" → /profile/edit và paywall → /pro).
//     Promise resolve khi sheet đóng. Sau mỗi lần "Thêm vào nhật ký" thành công, dữ liệu
//     ngày [date] (và tháng/home) được làm mới bên trong qua invalidateNutrition(date).
//
//   <SuggestionsSheet date navigate onClose /> cũng được export (nội dung sheet).
//
// Ví dụ: const router = useRouter(); showSuggestionsSheet({ date: new Date(), navigate: router.push });

import { Icon } from "@/components/icons/Icon";
import { showSheet } from "@/components/overlay/overlay";
import { Colors } from "@/lib/colors";
import { SuggestionsMealPicker } from "./SuggestionsMealPicker";
import { ErrorBody, LoadingSkeleton } from "./SuggestionsStates";
import { SuggestionsLoaded } from "./SuggestionsLoaded";
import { useSuggestions } from "./useSuggestions";

const WEEKDAYS = ["Chủ nhật", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7"];

export interface ShowSuggestionsSheetOptions {
  date: Date;
  navigate: (href: string) => void;
}

export function showSuggestionsSheet({ date, navigate }: ShowSuggestionsSheetOptions): Promise<void> {
  return showSheet<void>((close) => <SuggestionsSheet date={date} navigate={navigate} onClose={() => close()} />, {
    bare: true,
    inShell: true,
  }).then(() => undefined);
}


export function SuggestionsSheet({
  date,
  navigate,
  onClose,
}: {
  date: Date;
  navigate: (href: string) => void;
  onClose: () => void;
}) {
  const { status, error, result, selected, added, addingAny, load, selectMealType, addSuggestion } =
    useSuggestions(date);

  const logged = result?.loggedMealTypes ?? [];
  const dayLabel = `${WEEKDAYS[date.getDay()]}, ${String(date.getDate()).padStart(2, "0")}/${String(date.getMonth() + 1).padStart(2, "0")}`;

  return (
    <div
      className="flex min-h-0 flex-col overflow-hidden"
      style={{
        background: `linear-gradient(to bottom, #F7F3FD 0%, ${Colors.white} 140px)`,
        borderRadius: "28px 28px 0 0",
        maxHeight: "85dvh",
        paddingBottom: "calc(16px + var(--sheet-bottom-inset, env(safe-area-inset-bottom)))",
      }}
    >
      <div style={{ padding: "12px 20px 0" }}>
        <div className="flex justify-center" style={{ marginBottom: 14 }}>
          <span className="block" style={{ width: 40, height: 4, borderRadius: 2, background: "#DDD6EA" }} />
        </div>
        <div className="flex items-center" style={{ gap: 12 }}>
          <div
            className="flex shrink-0 items-center justify-center rounded-full"
            style={{
              width: 40,
              height: 40,
              background: `linear-gradient(to bottom right, ${Colors.violet400}, ${Colors.indigo400})`,
            }}
          >
            <Icon name="restaurant_menu_rounded" size={21} color={Colors.white} />
          </div>
          <div className="min-w-0 flex-1">
            <h2
              className="font-baloo"
              style={{ fontSize: 19, fontWeight: 700, color: Colors.inkSoft, lineHeight: 1.25 }}
            >
              Gợi ý món còn thiếu
            </h2>
            <p className="font-inter" style={{ fontSize: 12, color: Colors.ink2 }}>
              AI gợi ý cho {dayLabel}
            </p>
          </div>
        </div>
        <div style={{ marginTop: 16 }}>
          <SuggestionsMealPicker selected={selected} logged={logged} onSelect={selectMealType} />
        </div>
      </div>

      <div
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
        style={{ padding: "16px 20px 4px", marginTop: 4, borderTop: "1px solid #EFEAF6" }}
      >
        {status === "loading" && <LoadingSkeleton />}
        {status === "error" && (
          <ErrorBody error={error} onClose={onClose} navigate={navigate} onRetry={() => void load()} />
        )}
        {status === "loaded" && result && (
          <SuggestionsLoaded
            result={result}
            added={added}
            addingAny={addingAny}
            onAdd={addSuggestion}
            onMore={() => void load({ refresh: true })}
          />
        )}
      </div>
    </div>
  );
}
