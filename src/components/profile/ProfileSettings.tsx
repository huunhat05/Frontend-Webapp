"use client";

// Nhóm cài đặt, nút đăng xuất và các dialog của tab Hồ sơ.

import { Icon, type IconName } from "@/components/icons/Icon";
import { NeuButton, NeuCard } from "@/components/neu";
import { NeuDialogShell, TextButton } from "@/components/overlay/NeuDialogShell";
import { showDialog } from "@/components/overlay/overlay";
import { APP_BUILD, APP_VERSION } from "@/lib/appInfo";
import { NeuRadius, NeuTones } from "@/lib/neu";
import { useAuth } from "@/stores/auth";
import { Colors } from "@/lib/colors";
import { T } from "./profileScreenTheme";

export function LogoutButton() {
  return (
    <NeuButton onClick={showLogoutDialog} tone="error" height={52}>
      <Icon name="logout_rounded" size={20} />
      <span className="font-baloo text-[16px] font-bold">Đăng xuất</span>
    </NeuButton>
  );
}

export function showAboutDialog() {
  showDialog((close) => (
    <NeuDialogShell
      icon="restaurant_rounded"
      title="Snaf"
      message={`Phiên bản ${APP_VERSION} (${APP_BUILD})\nChụp món ăn, AI tính calo và dinh dưỡng, theo dõi mục tiêu mỗi ngày.`}
      actions={
        <NeuButton onClick={() => close()} tone="violetPink" height={48}>
          <span className="font-baloo text-[16px] font-bold">Đóng</span>
        </NeuButton>
      }
    />
  ));
}

function showLogoutDialog() {
  showDialog((close) => (
    <NeuDialogShell
      icon="logout_rounded"
      iconTone={NeuTones.errorSoft}
      iconColor={Colors.error}
      title="Đăng xuất?"
      message="Bạn có chắc chắn muốn đăng xuất khỏi tài khoản?"
      actions={
        <>
          <NeuButton
            onClick={() => {
              close();
              void useAuth.getState().logout();
            }}
            tone="error"
            height={48}
          >
            <span className="font-baloo text-[16px] font-bold">Đăng xuất</span>
          </NeuButton>
          <div style={{ height: 4 }} />
          <TextButton className="w-full" color={T.text2} onClick={() => close()}>
            Hủy
          </TextButton>
        </>
      }
    />
  ));
}

export function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="font-inter text-[13px] font-semibold" style={{ color: T.text2, letterSpacing: 0.3 }}>
      {children}
    </h2>
  );
}

export interface SettingItem {
  icon: IconName;
  label: string;
  /** Chữ nhỏ bên phải (vd số sao đã chấm). */
  trailing?: string;
  onTap: () => void;
}

export function SettingsGroup({ items }: { items: SettingItem[] }) {
  // Nhóm cài đặt — neu card trắng r24, hàng cao 56 (ListTile).
  return (
    <NeuCard radius={NeuRadius.listItem} depth={5} padding={0} className="overflow-hidden">
      {items.map((it, i) => (
        <div key={it.label}>
          {i > 0 && <div style={{ height: 1, background: T.divider, marginLeft: 52 }} />}
          <button
            type="button"
            onClick={it.onTap}
            className="neu-btn flex w-full items-center text-left transition-colors hover:bg-black/[0.03]"
            style={{ minHeight: 56, padding: "2px 14px", cursor: "pointer", borderRadius: 0 }}
          >
            <span className="flex shrink-0 items-center justify-center" style={{ width: 36, height: 36, background: T.surface, borderRadius: 10 }}>
              <Icon name={it.icon} size={18} color={T.text} />
            </span>
            <span className="ml-4 min-w-0 flex-1 font-inter text-[14px] font-medium" style={{ color: T.text }}>
              {it.label}
            </span>
            {it.trailing && (
              <span className="mr-1 font-inter text-[13px] font-semibold" style={{ color: Colors.amber700 }}>
                {it.trailing}
              </span>
            )}
            <Icon name="chevron_right_rounded" size={18} color={T.hint} />
          </button>
        </div>
      ))}
    </NeuCard>
  );
}
