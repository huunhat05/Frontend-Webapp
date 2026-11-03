"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "@/components/Toast";
import { NeuButton, PasswordToggle } from "@/components/neu";
import { AuthFrame, useAuthCompact } from "@/components/auth/AuthFrame";
import {
  AuthHeroBackground,
  AuthHeroHeader,
  AuthSheetLayout,
  GENERIC_ERROR,
  NOOP,
  PASSWORD_REGEX,
  PillField,
  ResendRow,
  TextLink,
  bhai,
  submitLabelStyle,
  useCooldown,
} from "@/components/auth/AuthShared";
import { BrandColors } from "@/components/brand/AppLogo";
import { ApiError } from "@/lib/api/client";
import { authApi } from "@/lib/api/endpoints";
import { NeuDepth } from "@/lib/neu";
import { Routes } from "@/lib/routes";
import { Colors } from "@/lib/colors";

const COOLDOWN_SECONDS = 60;

export function ResetPasswordScreen() {
  return (
    <AuthFrame cardColor={BrandColors.top}>
      <AuthHeroBackground>
        <ResetPasswordBody />
      </AuthHeroBackground>
    </AuthFrame>
  );
}

interface Errors {
  otp?: string;
  password?: string;
  confirm?: string;
}

function ResetPasswordBody() {
  const router = useRouter();
  const email = useSearchParams().get("email") ?? "";
  const compact = useAuthCompact();
  const fieldH = compact ? 48 : 52;

  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [obscurePassword, setObscurePassword] = useState(true);
  const [obscureConfirm, setObscureConfirm] = useState(true);
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const { remaining, start } = useCooldown();

  function validate() {
    const next: Errors = {};
    const o = otp.trim();
    if (!o) next.otp = "Vui lòng nhập mã OTP";
    else if (o.length < 4) next.otp = "Mã OTP không hợp lệ";
    if (!password) next.password = "Vui lòng nhập mật khẩu mới";
    else if (password.length < 8 || password.length > 64) next.password = "Mật khẩu phải từ 8 đến 64 ký tự";
    else if (!PASSWORD_REGEX.test(password)) next.password = "Mật khẩu cần có chữ hoa, chữ thường và chữ số";
    if (!confirm) next.confirm = "Vui lòng xác nhận mật khẩu";
    else if (confirm !== password) next.confirm = "Mật khẩu xác nhận không khớp";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function submit() {
    if (!validate()) return;
    setSubmitting(true);
    try {
      await authApi.resetPassword(email, otp.trim(), password);
      toast.success("Đặt lại mật khẩu thành công. Vui lòng đăng nhập lại.");
      router.replace(Routes.authLogin);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.friendlyMessage : GENERIC_ERROR);
    } finally {
      setSubmitting(false);
    }
  }

  async function resend() {
    if (remaining > 0 || resending) return;
    setResending(true);
    try {
      await authApi.forgotPassword(email);
      toast.info("Đã gửi lại mã OTP, kiểm tra email của bạn.", "mark_email_unread_outlined");
      start(COOLDOWN_SECONDS);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.friendlyMessage : "Không gửi được mã, vui lòng thử lại.");
    } finally {
      setResending(false);
    }
  }

  return (
    <AuthSheetLayout
      header={<AuthHeroHeader title="Đặt lại mật khẩu" subtitle={"Nhập mã OTP đã gửi qua email và\nmật khẩu mới của bạn."} />}
    >
      <form
        noValidate
        className="flex flex-col items-center"
        onSubmit={(ev) => {
          ev.preventDefault();
          void submit();
        }}
      >
        {/* Email đích (chỉ đọc) */}
        <p className="break-all text-center" style={bhai(14, 500, Colors.violetInk, -0.14)}>
          {email}
        </p>
        <div style={{ height: 16 }} />

        <PillField
          hint="Nhập mã OTP"
          className="w-full"
          height={fieldH}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={10}
          value={otp}
          onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 10))}
          error={errors.otp}
        />
        <div style={{ height: compact ? 10 : 14 }} />

        <PillField
          hint="Mật khẩu mới"
          className="w-full"
          height={fieldH}
          type={obscurePassword ? "password" : "text"}
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
          suffixIcon={<PasswordToggle visible={!obscurePassword} onToggle={() => setObscurePassword((v) => !v)} />}
        />
        {/* Gợi ý quy tắc mật khẩu */}
        <p className="w-full" style={{ ...bhai(11, 400, "#808080", -0.11), padding: "4px 0 0 10px" }}>
          8–64 ký tự, gồm chữ hoa, chữ thường và ít nhất 1 chữ số.
        </p>
        <div style={{ height: compact ? 10 : 14 }} />

        <PillField
          hint="Xác nhận mật khẩu"
          className="w-full"
          height={fieldH}
          type={obscureConfirm ? "password" : "text"}
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          error={errors.confirm}
          suffixIcon={<PasswordToggle visible={!obscureConfirm} onToggle={() => setObscureConfirm((v) => !v)} />}
        />
        <div style={{ height: 22 }} />

        <NeuButton
          type="submit"
          onClick={NOOP}
          loading={submitting}
          tone="authPurple"
          height={compact ? 50 : 54}
          depth={compact ? NeuDepth.m : NeuDepth.l}
          aria-label="Đặt lại mật khẩu"
        >
          <span style={submitLabelStyle()}>Đặt lại mật khẩu</span>
        </NeuButton>
        <div style={{ height: 12 }} />

        <ResendRow isLoading={resending} cooldownRemaining={remaining} onResend={() => void resend()} />
        <div style={{ height: 18 }} />

        <TextLink padded onClick={() => router.push(Routes.authLogin)} style={bhai(15, 500, Colors.violetInk, -0.15)}>
          Quay lại đăng nhập
        </TextLink>
      </form>
    </AuthSheetLayout>
  );
}
