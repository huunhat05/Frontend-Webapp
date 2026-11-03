"use client";

// Port nutrition_result_screen.dart: nhập ghi chú → AI phân tích ảnh → sửa
// món / loại bữa / ngày → chấm điểm lại (debounce) → lưu bữa ăn.
// Ảnh lấy từ useCapture (camera đặt vào); không có ảnh (vd tải lại trang) →
// quay lại camera. State/handler nằm ở useMealReview.

import { useRouter } from "next/navigation";
import { NeuSurface } from "@/components/neu";
import { DesktopFrame } from "@/components/nav/MainShell";
import { showPaywall } from "@/components/pro/Paywall";
import { NoteInput } from "@/components/nutrition/NoteInput";
import { OutcomeCard } from "@/components/nutrition/OutcomeCard";
import { Analyzing } from "@/components/nutrition/AnalyzingCard";
import { ResultSuccess } from "@/components/nutrition/ResultSuccess";
import { PhotoHero, ReviewActions, ReviewHeader, type HeroBadge } from "@/components/nutrition/MealReviewParts";
import { CARD_GRADIENT, friendlyErrorMessage } from "@/components/nutrition/mealReviewShared";
import { useMealReview } from "@/components/nutrition/useMealReview";
import { NeuDepth, NeuTones } from "@/lib/neu";
import { useBreakpoint } from "@/lib/useBreakpoint";
import { useAnalysis } from "@/stores/analysis";
import { Colors, Alpha } from "@/lib/colors";

export function NutritionResultScreen() {
  const router = useRouter();
  const { isDesktop } = useBreakpoint();
  const m = useMealReview();
  const { blob, url, job, status, error, note, setNote, analyze, retake, leaveWhileAnalyzing } = m;

  if (!blob || !url) return <div className="min-h-dvh bg-white" />;

  const headerPhoto = (size: number) => (
    <div className="flex justify-center" style={{ paddingBottom: NeuDepth.s }}>
      <NeuSurface
        tone={NeuTones.lavenderCard}
        radius={20}
        depth={NeuDepth.s}
        width={size}
        height={size}
        style={{ padding: 3, background: CARD_GRADIENT }}
      >
        <div className="h-full w-full overflow-hidden" style={{ borderRadius: 17 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt="Ảnh món ăn" width={size} height={size} className="h-full w-full object-cover" />
        </div>
      </NeuSurface>
    </div>
  );

  // Màn xác nhận ảnh + kết quả không thành (chưa có món để sửa) dùng bố cục ảnh lớn.
  const reviewing = status !== "success";

  const heroBadge: HeroBadge | null =
    status === "noFood"
      ? {
          text: "Không thấy món ăn",
          icon: "no_food_rounded",
          color: "#92400E",
          bg: Colors.warningLight,
        }
      : status === "error"
        ? {
            text: "Chưa phân tích được",
            icon: "error_outline_rounded",
            color: "#991B1B",
            bg: Colors.errorLight,
          }
        : null;

  const body = (() => {
    switch (status) {
      case "input":
        return (
          <>
            <NoteInput note={note} onNote={setNote} onAnalyze={analyze} />
            {isDesktop && (
              <div style={{ marginTop: 22 }}>
                <ReviewActions onAnalyze={analyze} onRetake={retake} />
              </div>
            )}
          </>
        );
      case "analyzing":
        return <Analyzing onLeave={leaveWhileAnalyzing} />;
      case "error": {
        const limit = error?.code === "ai_daily_limit_exceeded";
        const offline = error?.code === "network_error" || error?.code === "network_timeout";
        return (
          <OutcomeCard
            tone="error"
            icon={limit ? "hourglass_bottom_rounded" : offline ? "cloud_off_rounded" : "error_outline_rounded"}
            title={limit ? "Hết lượt phân tích hôm nay" : offline ? "Mất kết nối" : "Phân tích chưa thành công"}
            message={error ? friendlyErrorMessage(error) : "Có lỗi xảy ra, vui lòng thử lại."}
            primary={
              limit
                ? {
                    label: "Nâng cấp Pro",
                    icon: "workspace_premium_rounded",
                    onClick: () => showPaywall("photoLimit", router.push),
                  }
                : {
                    label: "Thử lại",
                    icon: "refresh_rounded",
                    onClick: analyze,
                  }
            }
            secondary={{
              label: "Chụp lại",
              icon: "photo_camera_rounded",
              onClick: retake,
            }}
          />
        );
      }
      case "noFood":
        return (
          <OutcomeCard
            tone="warn"
            icon="no_food_rounded"
            title="Không thấy món ăn trong ảnh"
            message="AI chưa nhận ra đồ ăn hay thức uống nào. Hãy chụp lại, hoặc thêm ghi chú mô tả món rồi thử lại."
            aiSaw={job?.result?.description || null}
            tips
            primary={{
              label: "Chụp lại",
              icon: "photo_camera_rounded",
              onClick: retake,
            }}
            secondary={{
              label: "Thêm ghi chú & thử lại",
              icon: "edit_note_rounded",
              onClick: () => {
                useAnalysis.getState().restoreToCapture();
                // Ô ghi chú render ở lượt sau → focus (cuộn tới + mở bàn phím).
                requestAnimationFrame(() => document.getElementById("snaf-note")?.focus());
              },
            }}
          />
        );
      case "success":
        return (
          <ResultSuccess
            description={m.description}
            mealType={m.mealType}
            changeMealType={m.changeMealType}
            score={m.score}
            scoring={m.scoring}
            comment={m.comment}
            flags={m.flags}
            date={m.date}
            setDate={m.setDate}
            dateInput={m.dateInput}
            pickDate={m.pickDate}
            minDate={m.minDate}
            maxDate={m.maxDate}
            items={m.items}
            openItemSheet={m.openItemSheet}
            removeItem={m.removeItem}
            totalCalories={m.totalCalories}
            totalProtein={m.totalProtein}
            totalFat={m.totalFat}
            totalCarbs={m.totalCarbs}
            saving={m.saving}
            save={m.save}
          />
        );
    }
  })();

  return (
    <DesktopFrame navIndex={2}>
      {isDesktop ? (
        <div className="mx-auto flex h-dvh w-full" style={{ maxWidth: 1100, padding: "32px 32px 0", gap: 40 }}>
          <div className="shrink-0" style={{ width: 380 }}>
            {reviewing ? (
              <PhotoHero url={url} analyzing={status === "analyzing"} aspect="1 / 1" badge={heroBadge} />
            ) : (
              headerPhoto(380)
            )}
          </div>
          <div className="min-w-0 flex-1 overflow-y-auto" style={{ paddingBottom: 32 }}>
            {body}
          </div>
        </div>
      ) : reviewing ? (
        <div
          className="min-h-dvh"
          style={{
            background: `linear-gradient(to bottom, #F6F1FD 0%, ${Colors.white} 46%)`,
            padding: "0 20px",
            paddingTop: "calc(14px + env(safe-area-inset-top))",
            paddingBottom:
              status === "input"
                ? "calc(108px + env(safe-area-inset-bottom))"
                : "calc(28px + env(safe-area-inset-bottom))",
          }}
        >
          <ReviewHeader
            onBack={status === "analyzing" ? leaveWhileAnalyzing : retake}
            title={status === "input" || status === "analyzing" ? "Xác nhận ảnh" : "Kết quả phân tích"}
            subtitle={
              status === "input" || status === "analyzing"
                ? "Kiểm tra ảnh rõ món ăn rồi bấm Phân tích"
                : status === "noFood"
                  ? "AI chưa tìm thấy món ăn"
                  : "Có lỗi khi phân tích ảnh"
            }
          />
          <div className="mx-auto" style={{ maxWidth: 440, marginTop: 16 }}>
            <PhotoHero url={url} analyzing={status === "analyzing"} aspect="16 / 11" badge={heroBadge} />
            <div style={{ height: 18 }} />
            {body}
          </div>
          {status === "input" && (
            <div
              className="fixed inset-x-0 bottom-0 z-30"
              style={{
                padding: "14px 20px",
                paddingBottom: "calc(14px + env(safe-area-inset-bottom))",
                background: `linear-gradient(to bottom, ${Alpha.white0} 0%, rgba(255,255,255,0.94) 30%, ${Colors.white} 100%)`,
              }}
            >
              <div className="mx-auto" style={{ maxWidth: 440 }}>
                <ReviewActions onAnalyze={analyze} onRetake={retake} />
              </div>
            </div>
          )}
        </div>
      ) : (
        <div
          className="min-h-dvh bg-white"
          style={{
            padding: "20px 20px 32px",
            paddingTop: "calc(20px + env(safe-area-inset-top))",
            paddingBottom: "calc(32px + env(safe-area-inset-bottom))",
          }}
        >
          {headerPhoto(160)}
          <div style={{ height: 20 }} />
          {body}
        </div>
      )}
    </DesktopFrame>
  );
}
