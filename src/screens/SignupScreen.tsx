"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/components/Toast";
import { NeuButton, NeuSegmented, NeuTapField, PasswordToggle } from "@/components/neu";
import { AuthFrame, useAuthCompact } from "@/components/auth/AuthFrame";
import {
  AuthHeroBackground,
  AuthHeroHeader,
  AuthScrollLayout,
  EMAIL_REGEX,
  GENERIC_ERROR,
  NOOP,
  OrDivider,
  PASSWORD_REGEX,
  PillField,
  TextLink,
  bhai,
  pillInputStyle,
} from "@/components/auth/AuthShared";
import { GoogleAuthButton } from "@/components/auth/GoogleAuthButton";
import { BrandColors } from "@/components/brand/AppLogo";
import { ApiError, errorMessage } from "@/lib/api/client";
import { authApi } from "@/lib/api/endpoints";
import { NeuDepth, NeuTones } from "@/lib/neu";
import { Routes } from "@/lib/routes";
import { useAuth } from "@/stores/auth";
import { Colors } from "@/lib/colors";

const GENDERS = [
  ["MALE", "Nam"],
  ["FEMALE", "Nữ"],
  ["OTHER", "Khác"],
] as const;
type Gender = (typeof GENDERS)[number][0];

const pad = (n: number, len = 2) => String(n).padStart(len, "0");
/** yyyy-MM-dd theo giờ địa phương (giá trị của <input type="date">). */
const toInputValue = (d: Date) => `${pad(d.getFullYear(), 4)}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const formatDob = (d: Date) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${pad(d.getFullYear(), 4)}`;

export function SignupScreen() {
  return (
    <AuthFrame cardColor={BrandColors.top}>
      <AuthHeroBackground>
        <SignupBody />
      </AuthHeroBackground>
    </AuthFrame>
  );
}

function SignupBody() {
  const router = useRouter();
  const loginWithGoogle = useAuth((s) => s.loginWithGoogle);
  const compact = useAuthCompact();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [obscure, setObscure] = useState(true);
  const [dob, setDob] = useState<Date | null>(null);
  const [gender, setGender] = useState<Gender | null>(null);
  const [dobTouched, setDobTouched] = useState(false);
  const [genderTouched, setGenderTouched] = useState(false);
  const [errors, setErrors] = useState<{ fullName?: string; email?: string; password?: string }>({});
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const dateRef = useRef<HTMLInputElement>(null);

  const fieldH = compact ? 48 : 52;
  const gap = compact ? 10 : 14;

  const dobError = !dob ? "Vui lòng chọn ngày sinh" : null;
  const genderError = gender === null ? "Vui lòng chọn giới tính" : null;

  function pickDob() {
    const el = dateRef.current;
    if (!el) return;
    const now = new Date();
    el.value = toInputValue(dob ?? new Date(now.getFullYear() - 18, now.getMonth(), now.getDate()));
    el.max = toInputValue(now);
    el.min = "1900-01-01";
    try {
      el.showPicker();
    } catch {
      el.focus();
      el.click();
    }
  }

  function onDateChange(value: string) {
    if (!value) return;
    const [y, m, d] = value.split("-").map(Number);
    if (!y || !m || !d) return;
    setDob(new Date(y, m - 1, d));
    setDobTouched(true);
  }

  function validate() {
    const next: { fullName?: string; email?: string; password?: string } = {};
    if (!fullName.trim()) next.fullName = "Vui lòng nhập họ và tên";
    const e = email.trim();
    if (!e) next.email = "Vui lòng nhập email";
    else if (!EMAIL_REGEX.test(e)) next.email = "Email không hợp lệ";
    if (!password) next.password = "Vui lòng nhập mật khẩu";
    else if (password.length < 8) next.password = "Tối thiểu 8 ký tự";
    else if (password.length > 64) next.password = "Tối đa 64 ký tự";
    else if (!PASSWORD_REGEX.test(password)) next.password = "Mật khẩu cần có chữ hoa, chữ thường và chữ số";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function submit() {
    if (loading || googleLoading) return;
    setDobTouched(true);
    setGenderTouched(true);
    const formValid = validate();
    if (!formValid || dobError || genderError || !dob) return;
    if (dob.getTime() >= Date.now()) {
      setDob(null); // ngày ở tương lai (không thể chọn được qua hộp chọn ngày vì đã chặn max)
      return;
    }
    setLoading(true);
    try {
      const mail = email.trim();
      await authApi.register(mail, password, {
        fullName: fullName.trim(),
        dob: toInputValue(dob),
        gender: gender ?? undefined,
      });
      toast.info("Vui lòng kiểm tra email lấy mã OTP", "mark_email_unread_outlined");
      router.push(`${Routes.authVerifyOtp}?email=${encodeURIComponent(mail)}`);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.friendlyMessage : GENERIC_ERROR);
    } finally {
      setLoading(false);
    }
  }

  // Google Sign-In ở màn đăng ký dùng chung luồng với login: backend tự tạo tài khoản nếu chưa có.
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
    <AuthScrollLayout header={<AuthHeroHeader title="Tạo tài khoản mới" subtitle="Bắt đầu ăn uống thông minh cùng Snaf" />} bottomPadding={34}>
      <form
        noValidate
        onSubmit={(ev) => {
          ev.preventDefault();
          void submit();
        }}
      >
        <PillField
          hint="Họ và tên"
          height={fieldH}
          autoComplete="name"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          error={errors.fullName}
        />
        <div style={{ height: gap }} />

        {/* Ngày sinh — hộp chọn ngày gốc của trình duyệt, mở bằng showPicker() */}
        <div className="relative">
          <NeuTapField
            text={dob ? formatDob(dob) : "Ngày sinh"}
            isPlaceholder={!dob}
            onClick={pickDob}
            height={fieldH}
            error={dobTouched ? dobError : null}
            textStyle={pillInputStyle}
            hintStyle={bhai(18, 500, Colors.neuHint, -0.18)}
            label="Ngày sinh"
          />
          <input
            ref={dateRef}
            type="date"
            tabIndex={-1}
            aria-hidden
            onChange={(e) => onDateChange(e.target.value)}
            style={{ position: "absolute", left: 0, top: fieldH, width: 1, height: 1, opacity: 0, pointerEvents: "none" }}
          />
        </div>
        <div style={{ height: gap }} />

        <NeuSegmented
          options={GENDERS}
          value={gender}
          onChange={(g) => {
            setGender(g);
            setGenderTouched(true);
          }}
          height={compact ? 50 : 54}
          error={genderTouched ? genderError : null}
          thumbTone={NeuTones.authPurple}
          selectedStyle={bhai(16, 700, Colors.violetInk, -0.16)}
          unselectedStyle={bhai(16, 600, Colors.black, -0.16)}
          label="Giới tính"
        />
        <div style={{ height: gap }} />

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
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
          suffixIcon={<PasswordToggle visible={!obscure} onToggle={() => setObscure((v) => !v)} />}
        />
        <div style={{ height: compact ? 18 : 22 }} />

        <NeuButton
          type="submit"
          onClick={NOOP}
          loading={loading}
          tone="authPurple"
          height={compact ? 50 : 54}
          depth={compact ? NeuDepth.m : NeuDepth.l}
          aria-label="Đăng ký"
        >
          <span style={bhai(19, 700, "currentColor", -0.19)}>Đăng ký</span>
        </NeuButton>
        <div style={{ height: compact ? 10 : 14 }} />

        <div className="flex items-center justify-center whitespace-nowrap">
          <span style={bhai(15, 500, Colors.black, -0.15)}>Bạn đã có tài khoản ? </span>
          <TextLink onClick={() => router.push(Routes.authLogin)} style={bhai(15, 500, Colors.violetInk, -0.15)}>
            Đăng nhập ngay
          </TextLink>
        </div>
        <div style={{ height: compact ? 18 : 26 }} />

        <OrDivider label="Hoặc đăng ký với" />
        <div style={{ height: compact ? 14 : 18 }} />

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
