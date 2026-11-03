"use client";

// Dialog cập nhật / thông báo — port _evaluateDialogs / _maybeShowAnnouncement
// của lib/main.dart: dialog cập nhật ưu tiên; thông báo chỉ hiện khi đã đăng
// nhập, một lần cho mỗi phiên đăng nhập, cho tới khi bấm "Không hiển thị lại"
// (lưu theo id trong localStorage `announcement_hidden_<id>`), trễ 600ms để chờ
// điều hướng sau đăng nhập ổn định, không hiện khi đang bảo trì.

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { NeuButton } from "@/components/neu";
import { NeuDialogShell, TextButton } from "@/components/overlay/NeuDialogShell";
import { showDialog } from "@/components/overlay/overlay";
import { prefs } from "@/lib/api/tokens";
import type { AppStatus } from "@/lib/api/models";
import { useAppStatus } from "@/lib/query";
import { useAuth } from "@/stores/auth";
import { Colors } from "@/lib/colors";

type UpdateInfo = NonNullable<AppStatus["update"]>;
type Announcement = AppStatus["announcement"];

function openUrl(url: string) {
  try {
    window.open(url, "_blank", "noopener,noreferrer");
  } catch {
    // Best-effort — link có thể vẫn mở ở cấp hệ điều hành.
  }
}

// ── Dialog cập nhật ─────────────────────────────────────────────────────────

/** forceUpdate = true: không có nút "Để sau" (và caller đặt dismissible: false). */
function UpdateDialog({ info, close }: { info: UpdateInfo; close: () => void }) {
  return (
    <NeuDialogShell
      icon="system_update_rounded"
      title={info.title ? info.title : "Cập nhật ứng dụng"}
      message={
        info.description
          ? info.description
          : `Phiên bản mới (${info.latestVersion}) đã sẵn sàng. Vui lòng cập nhật để trải nghiệm tốt nhất.`
      }
      actions={
        <>
          <NeuButton onClick={() => openUrl(info.updateUrl)} tone="primary" height={48}>
            <span className="font-baloo text-[16px] font-bold">Cập nhật ngay</span>
          </NeuButton>
          {!info.forceUpdate && (
            <div style={{ marginTop: 4 }}>
              <TextButton onClick={close} color={Colors.ink2} className="w-full font-medium!">
                Để sau
              </TextButton>
            </div>
          )}
        </>
      }
    />
  );
}

// ── Dialog thông báo ────────────────────────────────────────────────────────

/** Đóng với giá trị `true` khi người dùng tick "Không hiển thị lại" rồi đóng. */
function AnnouncementDialog({ announcement, close }: { announcement: Announcement; close: (dontShowAgain: boolean) => void }) {
  const [dontShowAgain, setDontShowAgain] = useState(false);
  const actionUrl = announcement.actionUrl;
  return (
    <NeuDialogShell
      icon="campaign_rounded"
      title={announcement.title ?? "Thông báo"}
      message={announcement.message ? announcement.message : null}
      actions={
        <>
          {/* Tick để không hiện lại thông báo này (thông báo mới vẫn hiện). */}
          <button
            type="button"
            role="checkbox"
            aria-checked={dontShowAgain}
            onClick={() => setDontShowAgain((v) => !v)}
            className="flex items-center justify-center rounded-xl hover:bg-black/[0.04]"
            style={{ padding: "4px 8px", minHeight: 44, cursor: "pointer" }}
          >
            <span className="flex shrink-0 items-center justify-center" style={{ width: 36, height: 36 }}>
              <span
                className="flex items-center justify-center"
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: 5,
                  background: dontShowAgain ? Colors.primary : "transparent",
                  border: dontShowAgain ? `2px solid ${Colors.primary}` : `2px solid ${Colors.ink2}`,
                  transition: "background-color 120ms, border-color 120ms",
                }}
              >
                {dontShowAgain && <Icon name="check_rounded" size={14} color={Colors.white} />}
              </span>
            </span>
            <span className="min-w-0 font-inter text-[13px] text-ink-2">Không hiển thị lại thông báo này</span>
          </button>
          <div style={{ height: 10 }} />

          {/* "Đóng" là hành động chính — luôn hiện. */}
          <NeuButton onClick={() => close(dontShowAgain)} tone="primary" height={48}>
            <span className="font-baloo text-[16px] font-bold">Đóng</span>
          </NeuButton>

          {actionUrl && (
            <div style={{ marginTop: 4 }}>
              <TextButton onClick={() => openUrl(actionUrl)} className="w-full font-medium!">
                Xem thêm
              </TextButton>
            </div>
          )}
        </>
      }
    />
  );
}

// ── Điều phối ───────────────────────────────────────────────────────────────

export function AppStatusDialogs() {
  const { data: status, dataUpdatedAt, refetch } = useAppStatus();
  const authStatus = useAuth((s) => s.status);
  const isAuth = authStatus === "authed";

  // Chặn xếp chồng dialog thứ hai khi người dùng quay lại app lúc dialog trước còn mở.
  const updateVisible = useRef(false);
  const announcementVisible = useRef(false);
  // Id thông báo đã hiện trong phiên đăng nhập này (reset khi đăng xuất).
  const seenThisSession = useRef<string | null>(null);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // Quay lại tab → tải lại /app/status (như resume của Flutter).
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") void refetch();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [refetch]);

  // Đăng xuất → lần đăng nhập sau hiện lại thông báo.
  useEffect(() => {
    if (authStatus === "guest") seenThisSession.current = null;
  }, [authStatus]);

  // Mỗi lần có status mới (kể cả dữ liệu y hệt) hoặc vừa đăng nhập → xét lại.
  useEffect(() => {
    if (!status) return;

    // Không hiện dialog khi đang bảo trì — màn chặn chiếm toàn UI.
    if (status.maintenance.active) return;

    // Dialog cập nhật được ưu tiên; thông báo bỏ qua, xét lại ở lần sau.
    const update = status.update;
    if (update && update.hasUpdate && !updateVisible.current) {
      updateVisible.current = true;
      void showDialog<void>((close) => <UpdateDialog info={update} close={() => close()} />, {
        dismissible: !update.forceUpdate,
      }).finally(() => {
        updateVisible.current = false;
      });
      return;
    }
    if (updateVisible.current) return;

    // Thông báo — chỉ hiện sau khi đã đăng nhập.
    const a = status.announcement;
    if (isAuth && a.hasAnnouncement && a.id && !announcementVisible.current) {
      void maybeShowAnnouncement(a, a.id);
    }

    async function maybeShowAnnouncement(announcement: Announcement, id: string) {
      if (seenThisSession.current === id) return;
      // Đánh dấu TRƯỚC các await để refetch dồn dập không mở 2 dialog.
      seenThisSession.current = id;
      announcementVisible.current = true;
      try {
        if (prefs.get(`announcement_hidden_${id}`) === "true") return;

        // Chờ điều hướng sau đăng nhập ổn định rồi mới mở dialog.
        await new Promise((r) => setTimeout(r, 600));
        if (!mounted.current || useAuth.getState().status !== "authed") {
          seenThisSession.current = null;
          return;
        }

        const dontShowAgain = await showDialog<boolean>((close) => (
          <AnnouncementDialog announcement={announcement} close={(v) => close(v)} />
        ));
        if (dontShowAgain) prefs.set(`announcement_hidden_${id}`, "true");
      } finally {
        announcementVisible.current = false;
      }
    }
  }, [status, dataUpdatedAt, isAuth]);

  return null;
}
