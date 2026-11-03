"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "@/components/Toast";
import { NeuButton } from "@/components/neu";
import { AuthFrame, useAuthCompact } from "@/components/auth/AuthFrame";
import {
  AuthHeroBackground,
  AuthHeroHeader,
  AuthSheetLayout,
  GENERIC_ERROR,
  NOOP,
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

export function VerifyOtpScreen() {
  return (
    <AuthFrame cardColor={BrandColors.top}>
      <AuthHeroBackground>
        <VerifyOtpBody />
      </AuthHeroBackground>
    </AuthFrame>
  );
}

function VerifyOtpBody() {
  const router = useRouter();
  const email = useSearchParams().get("email") ?? "";
  const compact = useAuthCompact();
  const [otp, setOtp] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const { remaining, start } = useCooldown();

  async function submit() {
    const v = otp.trim();
    const err = !v ? "Vui lòng nhập mã OTP" : v.length < 4 ? "Mã OTP không hợp lệ" : null;
    setError(err);
    if (err) return;
    setVerifying(true);
    try {
      await authApi.verifyOtp(email, v);
      toast.success("Xác thực thành công, hãy đăng nhập");
      router.replace(Routes.authLogin);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.friendlyMessage : GENERIC_ERROR);
    } finally {
      setVerifying(false);
    }
  }

  async function resend() {
    if (remaining > 0 || resending) return;
    setResending(true);
    try {
      await authApi.resendOtp(email);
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
      header={
        <AuthHeroHeader
          title="Xác thực email"
          subtitle={"Chúng tôi đã gửi mã OTP đến email bên dưới.\nVui lòng kiểm tra hộp thư và nhập mã."}
        />
      }
    >
      <form
        noValidate
        className="flex flex-col items-center"
        onSubmit={(ev) => {
          ev.preventDefault();
          void submit();
        }}
      >
        <p className="break-all text-center" style={bhai(14, 500, Colors.violetInk, -0.14)}>
          {email}
        </p>
        <div style={{ height: 16 }} />

        <PillField
          hint="Nhập mã OTP"
          className="w-full"
          height={compact ? 48 : 52}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={10}
          value={otp}
          onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 10))}
          error={error}
        />
        <div style={{ height: 22 }} />

        <NeuButton
          type="submit"
          onClick={NOOP}
          loading={verifying}
          tone="authPurple"
          height={compact ? 50 : 54}
          depth={compact ? NeuDepth.m : NeuDepth.l}
          aria-label="Xác thực"
        >
          <span style={submitLabelStyle()}>Xác thực</span>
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
