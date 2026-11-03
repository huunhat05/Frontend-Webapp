"use client";

// Thao tác không phụ thuộc state của màn AI Coach: sao chép câu trả lời, xác nhận xoá lịch sử.

import { NeuButton } from "@/components/neu";
import { NeuDialogShell, TextButton } from "@/components/overlay/NeuDialogShell";
import { showDialog } from "@/components/overlay/overlay";
import { toast } from "@/components/Toast";
import { errorMessage } from "@/lib/api/client";
import { NeuTones } from "@/lib/neu";
import { useCoach } from "@/stores/coach";
import { Colors } from "@/lib/colors";

export const copyReply = async (content: string) => {
  try {
    await navigator.clipboard.writeText(content);
    toast.success("Đã sao chép câu trả lời");
  } catch {
    toast.error("Có lỗi xảy ra, vui lòng thử lại.");
  }
};

export const confirmClearHistory = async () => {
  const confirmed = await showDialog<boolean>((close) => (
    <NeuDialogShell
      icon="delete_outline_rounded"
      iconTone={NeuTones.errorSoft}
      iconColor={Colors.error}
      title="Xoá lịch sử trò chuyện?"
      message="Toàn bộ tin nhắn với AI Coach sẽ bị xoá vĩnh viễn."
      actions={
        <>
          <NeuButton tone="error" height={48} onClick={() => close(true)}>
            <span className="font-baloo" style={{ fontSize: 16, fontWeight: 700 }}>
              Xoá
            </span>
          </NeuButton>
          <div style={{ height: 4 }} />
          <TextButton className="w-full" color={Colors.ink2} onClick={() => close(false)}>
            Huỷ
          </TextButton>
        </>
      }
    />
  ));
  if (confirmed !== true) return;
  try {
    await useCoach.getState().clearHistory();
  } catch (e) {
    toast.error(errorMessage(e));
  }
};
