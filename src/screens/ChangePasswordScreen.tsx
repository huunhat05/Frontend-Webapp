"use client";

// Đổi mật khẩu — port change_password_screen.dart. Backend thu hồi mọi phiên
// nên sau khi đổi, auth store tự đăng xuất; AppGate đưa về màn đăng nhập.

import { useState } from "react";
import { toast } from "@/components/Toast";
import { Icon } from "@/components/icons/Icon";
import { DesktopFrame } from "@/components/nav/MainShell";
import { NeuButton, NeuTextField } from "@/components/neu";
import { PlainPage } from "@/components/profile/PlainPage";
import { ApiError } from "@/lib/api/client";
import { useAuth } from "@/stores/auth";
import { Colors } from "@/lib/colors";

// Ít nhất 1 chữ thường, 1 chữ hoa, 1 chữ số (giống màn đặt lại mật khẩu).
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/;

const inputStyle: React.CSSProperties = { fontSize: 14, color: Colors.inkSoft };

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-2 font-inter text-[13px] font-semibold" style={{ color: Colors.gray700 }}>
      {children}
    </div>
  );
}

function EyeButton({ visible, onToggle }: { visible: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={visible ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
      aria-pressed={visible}
      className="flex h-12 w-12 items-center justify-center rounded-full transition-colors hover:bg-black/[0.05]"
      style={{ cursor: "pointer" }}
    >
      <Icon name={visible ? "visibility_off_outlined" : "visibility_outlined"} size={20} color={Colors.hint} />
    </button>
  );
}

export function ChangePasswordScreen() {
  const changePassword = useAuth((s) => s.changePassword);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNext, setShowNext] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState<{ current?: string | null; next?: string | null; confirm?: string | null }>({});
  const [submitting, setSubmitting] = useState(false);

  function validate() {
    const e = {
      current: current ? null : "Vui lòng nhập mật khẩu hiện tại",
      next: !next
        ? "Vui lòng nhập mật khẩu mới"
        : next.length < 8 || next.length > 64
          ? "Mật khẩu phải từ 8 đến 64 ký tự"
          : !PASSWORD_REGEX.test(next)
            ? "Mật khẩu cần có chữ hoa, chữ thường và chữ số"
            : next === current
              ? "Mật khẩu mới phải khác mật khẩu hiện tại"
              : null,
      confirm: !confirm ? "Vui lòng xác nhận mật khẩu mới" : confirm !== next ? "Mật khẩu xác nhận không khớp" : null,
    };
    setErrors(e);
    return !e.current && !e.next && !e.confirm;
  }

  async function submit() {
    if (submitting || !validate()) return;
    setSubmitting(true);
    try {
      await changePassword(current, next);
      toast.success("Đổi mật khẩu thành công. Vui lòng đăng nhập lại.");
      // Không điều hướng thủ công — auth đã về "guest", AppGate sẽ đưa về đăng nhập.
    } catch (e) {
      toast.error(e instanceof ApiError ? e.friendlyMessage : "Có lỗi xảy ra, vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <DesktopFrame navIndex={4}>
      <PlainPage title="Đổi mật khẩu">
        {() => (
          <div className="mx-auto" style={{ maxWidth: 560, padding: "8px 20px 32px" }}>
            <style>{`.pf-input .neu-input::placeholder{color:${Colors.placeholder}}`}</style>
            <FieldLabel>Mật khẩu hiện tại</FieldLabel>
            <NeuTextField
              className="pf-input"
              hint="Nhập mật khẩu hiện tại"
              main
              type={showCurrent ? "text" : "password"}
              autoComplete="current-password"
              value={current}
              error={errors.current}
              onChange={(e) => setCurrent(e.target.value)}
              style={inputStyle}
              suffixIcon={<EyeButton visible={showCurrent} onToggle={() => setShowCurrent((v) => !v)} />}
            />
            <div style={{ height: 18 }} />

            <FieldLabel>Mật khẩu mới</FieldLabel>
            <NeuTextField
              className="pf-input"
              hint="Nhập mật khẩu mới"
              main
              type={showNext ? "text" : "password"}
              autoComplete="new-password"
              value={next}
              error={errors.next}
              onChange={(e) => setNext(e.target.value)}
              style={inputStyle}
              suffixIcon={<EyeButton visible={showNext} onToggle={() => setShowNext((v) => !v)} />}
            />
            <p className="font-inter text-[11px]" style={{ color: Colors.hint, paddingLeft: 4, paddingTop: 6 }}>
              8–64 ký tự, gồm chữ hoa, chữ thường và ít nhất 1 chữ số.
            </p>
            <div style={{ height: 18 }} />

            <FieldLabel>Xác nhận mật khẩu mới</FieldLabel>
            <NeuTextField
              className="pf-input"
              hint="Nhập lại mật khẩu mới"
              main
              type={showConfirm ? "text" : "password"}
              autoComplete="new-password"
              value={confirm}
              error={errors.confirm}
              onChange={(e) => setConfirm(e.target.value)}
              style={inputStyle}
              suffixIcon={<EyeButton visible={showConfirm} onToggle={() => setShowConfirm((v) => !v)} />}
            />
            <div style={{ height: 28 }} />

            <NeuButton onClick={submit} loading={submitting} tone="violetPink" height={52} aria-label="Đổi mật khẩu">
              <span className="font-baloo text-[16px] font-bold">Đổi mật khẩu</span>
            </NeuButton>
          </div>
        )}
      </PlainPage>
    </DesktopFrame>
  );
}
