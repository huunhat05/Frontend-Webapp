"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/components/Toast";
import { NeuButton } from "@/components/neu";
import { AuthFrame, useAuthCompact } from "@/components/auth/AuthFrame";
import {
  AuthHeroBackground,
  AuthHeroHeader,
  AuthSheetLayout,
  EMAIL_REGEX,
  GENERIC_ERROR,
  NOOP,
  PillField,
  TextLink,
  bhai,
  submitLabelStyle,
} from "@/components/auth/AuthShared";
import { BrandColors } from "@/components/brand/AppLogo";
import { ApiError } from "@/lib/api/client";
import { authApi } from "@/lib/api/endpoints";
import { NeuDepth } from "@/lib/neu";
import { Routes } from "@/lib/routes";
import { Colors } from "@/lib/colors";

export function ForgotPasswordScreen() {
  return (
    <AuthFrame cardColor={BrandColors.top}>
      <AuthHeroBackground>
        <ForgotPasswordBody />
      </AuthHeroBackground>
    </AuthFrame>
  );
}

function ForgotPasswordBody() {
  const router = useRouter();
  const compact = useAuthCompact();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit() {
    const v = email.trim();
    const err = !v ? "Vui lòng nhập email" : !EMAIL_REGEX.test(v) ? "Email không hợp lệ" : null;
    setError(err);
    if (err) return;
    setLoading(true);
    try {
      await authApi.forgotPassword(v);
      toast.info("Nếu email tồn tại, mã OTP đã được gửi. Vui lòng kiểm tra hộp thư.", "mark_email_unread_outlined");
      // Chuyển sang màn đặt lại mật khẩu, truyền email qua query param.
      router.push(`${Routes.authResetPassword}?email=${encodeURIComponent(v)}`);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.friendlyMessage : GENERIC_ERROR);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthSheetLayout
      header={<AuthHeroHeader title="Quên mật khẩu" subtitle={"Nhập email đã đăng ký. Chúng tôi sẽ gửi\nmã OTP để đặt lại mật khẩu của bạn."} />}
    >
      <form
        noValidate
        className="flex flex-col items-center"
        onSubmit={(ev) => {
          ev.preventDefault();
          void submit();
        }}
      >
        <PillField
          hint="Email của bạn"
          className="w-full"
          height={compact ? 48 : 52}
          type="email"
          inputMode="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={error}
        />
        <div style={{ height: 22 }} />

        <NeuButton
          type="submit"
          onClick={NOOP}
          loading={loading}
          tone="authPurple"
          height={compact ? 50 : 54}
          depth={compact ? NeuDepth.m : NeuDepth.l}
          aria-label="Gửi mã OTP"
        >
          <span style={submitLabelStyle()}>Gửi mã OTP</span>
        </NeuButton>
        <div style={{ height: 12 }} />

        <TextLink padded onClick={() => router.push(Routes.authLogin)} style={bhai(15, 500, Colors.violetInk, -0.15)}>
          Quay lại đăng nhập
        </TextLink>
      </form>
    </AuthSheetLayout>
  );
}
