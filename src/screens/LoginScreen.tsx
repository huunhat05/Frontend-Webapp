"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/components/Toast";
import { NeuButton, PasswordToggle } from "@/components/neu";
import { AuthFrame, useAuthCompact } from "@/components/auth/AuthFrame";
import {
  AuthHeroBackground,
  AuthHeroHeader,
  AuthScrollLayout,
  EMAIL_REGEX,
  GENERIC_ERROR,
  NOOP,
  OrDivider,
  PillField,
  TextLink,
  bhai,
} from "@/components/auth/AuthShared";
import { GoogleAuthButton } from "@/components/auth/GoogleAuthButton";
import { ApiError, errorMessage } from "@/lib/api/client";
import { NeuDepth } from "@/lib/neu";
import { Routes } from "@/lib/routes";
import { useAuth } from "@/stores/auth";
import { BrandColors } from "@/components/brand/AppLogo";
import { Colors } from "@/lib/colors";

export function LoginScreen() {
  return (
    <AuthFrame cardColor={BrandColors.top}>
      <AuthHeroBackground>
        <LoginBody />
      </AuthHeroBackground>
    </AuthFrame>
  );
}

function LoginBody() {
  const router = useRouter();
  const login = useAuth((s) => s.login);
  const loginWithGoogle = useAuth((s) => s.loginWithGoogle);
  const compact = useAuthCompact();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [obscure, setObscure] = useState(true);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const fieldH = compact ? 48 : 52;
  const gap = compact ? 10 : 14;

  function validate() {
    const next: { email?: string; password?: string } = {};
    const e = email.trim();
    if (!e) next.email = "Vui lòng nhập email";
    else if (!EMAIL_REGEX.test(e)) next.email = "Email không hợp lệ";
    if (!password) next.password = "Vui lòng nhập mật khẩu";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function submit() {
    if (loading || googleLoading) return;
    if (!validate()) return;
    setLoading(true);
    try {
      await login(email.trim(), password);
      // Điều hướng do AppGate lo.
    } catch (e) {
      if (e instanceof ApiError && e.code === "account_not_verified") {
        // Chuyển sang màn OTP để xác thực tài khoản.
        router.push(`${Routes.authVerifyOtp}?email=${encodeURIComponent(email.trim())}`);
        return;
      }
      toast.error(e instanceof ApiError ? e.friendlyMessage : GENERIC_ERROR);
    } finally {
      setLoading(false);
    }
  }

  async function signInWithGoogle(idToken: string, googleEmail: string | null) {
    if (loading || googleLoading) return;
    setGoogleLoading(true);
    try {
      await loginWithGoogle(idToken, googleEmail);
    } catch (e) {
      toast.error(errorMessage(e, GENERIC_ERROR));
    } finally {
      setGoogleLoading(false);
    }
  }

  return (
    <AuthScrollLayout
      header={<AuthHeroHeader title="Chào mừng trở lại" subtitle="Đăng nhập để tiếp tục theo dõi bữa ăn của bạn" />}
      bottomPadding={compact ? 20 : 34}
    >
      <form
        noValidate
        onSubmit={(ev) => {
          ev.preventDefault();
          void submit();
        }}
      >
        <PillField
          hint="Email"
          height={fieldH}
          type="email"
          inputMode="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
        />
        <div style={{ height: gap }} />

        <PillField
          hint="Mật khẩu"
          height={fieldH}
          type={obscure ? "password" : "text"}
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
          suffixIcon={<PasswordToggle visible={!obscure} onToggle={() => setObscure((v) => !v)} />}
        />
        <div style={{ height: 8 }} />

        {/* Quên mật khẩu? */}
        <div className="flex justify-end">
          <TextLink onClick={() => router.push(Routes.authForgotPassword)} style={bhai(13, 500, Colors.violetInk, -0.13)}>
            Quên mật khẩu?
          </TextLink>
        </div>
        <div style={{ height: compact ? 10 : 14 }} />

        <NeuButton
          type="submit"
          onClick={NOOP}
          loading={loading}
          tone="authPurple"
          height={compact ? 50 : 54}
          depth={compact ? NeuDepth.m : NeuDepth.l}
          aria-label="Đăng nhập"
        >
          <span style={bhai(19, 700, "currentColor", -0.19)}>Đăng nhập</span>
        </NeuButton>
        <div style={{ height: compact ? 10 : 14 }} />

        <div className="flex items-center justify-center whitespace-nowrap">
          <span style={bhai(15, 500, Colors.black, -0.15)}>Chưa có tài khoản ? </span>
          <TextLink onClick={() => router.push(Routes.authSignup)} style={bhai(15, 500, Colors.violetInk, -0.15)}>
            Đăng ký ngay
          </TextLink>
        </div>
        <div style={{ height: compact ? 16 : 26 }} />

        <OrDivider label="Hoặc đăng nhập với" />
        <div style={{ height: compact ? 12 : 18 }} />

        <GoogleAuthButton
          onCredential={(t, e) => void signInWithGoogle(t, e)}
          onError={(m) => toast.error(m)}
          isLoading={googleLoading}
          compact={compact}
        />
      </form>
    </AuthScrollLayout>
  );
}
