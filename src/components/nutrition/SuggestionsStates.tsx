// Trạng thái loading / lỗi của sheet gợi ý món.
import { NeuButton } from "@/components/neu";
import { Icon, type IconName } from "@/components/icons/Icon";
import { showPaywall } from "@/components/pro/Paywall";
import type { ApiError } from "@/lib/api/client";
import { Routes } from "@/lib/routes";
import { Colors } from "@/lib/colors";

export function LoadingSkeleton() {
  return (
    <div role="status" aria-label="Đang tải gợi ý" className="flex flex-col" style={{ gap: 12 }}>
      {[44, 76, 132, 132].map((h, i) => (
        <div
          key={i}
          className="animate-pulse"
          style={{ height: h, borderRadius: 18, background: Colors.lavenderCard }}
        />
      ))}
    </div>
  );
}

export function ErrorBody({
  error,
  onClose,
  navigate,
  onRetry,
}: {
  error: ApiError | null;
  onClose: () => void;
  navigate: (href: string) => void;
  onRetry: () => void;
}) {
  const code = error?.code;
  if (code === "profile_incomplete") {
    return (
      <MessageBlock
        icon="person_outline_rounded"
        message={error!.friendlyMessage}
        actionLabel="Hoàn thiện hồ sơ"
        onAction={() => {
          onClose();
          navigate(Routes.profileEdit);
        }}
      />
    );
  }
  if (code === "ai_suggestion_limit_exceeded") {
    return (
      <MessageBlock
        icon="hourglass_bottom_rounded"
        message={`${error!.friendlyMessage}.\nLượt mới có lúc 0h, hoặc nâng cấp Pro để gợi ý thêm ngay.`}
        actionLabel="Nâng cấp Pro"
        onAction={() => void showPaywall("suggestionLimit", navigate)}
      />
    );
  }
  return (
    <MessageBlock
      icon="cloud_off_rounded"
      message={error?.friendlyMessage ?? "Có lỗi xảy ra, vui lòng thử lại."}
      actionLabel="Thử lại"
      onAction={onRetry}
    />
  );
}

function MessageBlock({
  icon,
  message,
  actionLabel,
  onAction,
}: {
  icon: IconName;
  message: string;
  actionLabel: string;
  onAction: () => void;
}) {
  return (
    <div className="flex flex-col items-center" style={{ padding: "32px 0" }}>
      <Icon name={icon} size={40} color={Colors.hint} />
      <p
        className="whitespace-pre-line text-center font-inter"
        style={{ marginTop: 14, fontSize: 14, fontWeight: 500, color: Colors.inkSoft, lineHeight: 1.5 }}
      >
        {message}
      </p>
      <div style={{ marginTop: 18 }}>
        <NeuButton tone="violetPink" width={200} height={48} onClick={onAction}>
          <span className="font-baloo" style={{ fontSize: 16, fontWeight: 700 }}>
            {actionLabel}
          </span>
        </NeuButton>
      </div>
    </div>
  );
}
