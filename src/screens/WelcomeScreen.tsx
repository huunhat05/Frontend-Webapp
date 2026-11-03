"use client";

/* eslint-disable @next/next/no-img-element */

import { useRouter } from "next/navigation";
import { AuthFrame, SafeArea, useAuthCompact } from "@/components/auth/AuthFrame";
import { bhai } from "@/components/auth/AuthShared";
import { BrandColors } from "@/components/brand/AppLogo";
import { SparkleField } from "@/components/brand/BrandBackdrop";
import { NeuButton } from "@/components/neu";
import { Routes } from "@/lib/routes";
import { Colors, Alpha } from "@/lib/colors";

export function WelcomeScreen() {
  return (
    <AuthFrame cardColor={Colors.white}>
      <WelcomeBody />
    </AuthFrame>
  );
}

function WelcomeBody() {
  const router = useRouter();
  const compact = useAuthCompact();
  return (
    <div className="relative h-full overflow-hidden">
      {/* Nền thương hiệu: gradient logo + logo trắng */}
      <div className="absolute inset-0" style={{ background: BrandColors.gradient }}>
        <SparkleField color={Colors.white} opacity={0.55} />
        <div className="absolute" style={{ left: "50%", top: "25%", width: "42%", transform: "translate(-50%, -25%)" }}>
          <img src="/images/logo_mark_white.png" alt="" width={600} height={633} style={{ width: "100%", height: "auto", display: "block" }} />
        </div>
      </div>

      {/* Lớp phủ gradient trắng (~56% phía dưới) */}
      <div
        aria-hidden
        className="pointer-events-none absolute bottom-0 left-0 w-full"
        style={{ height: "56%", background: `linear-gradient(to bottom, ${Alpha.white0} 0%, ${Colors.white} 50%)` }}
      />

      {/* Nội dung phía trước */}
      <SafeArea className="absolute inset-0 flex flex-col justify-end">
        <div style={{ padding: "0 28px 38px" }}>
          <h1 style={bhai(42, 400, "#020202", -0.42, { lineHeight: 1.1 })}>Chào mừng !</h1>
          <p className="whitespace-pre-line" style={{ ...bhai(16.5, 400, Colors.black, -0.17, { lineHeight: 1.55 }), marginTop: 2 }}>
            {"Hãy tạo tài khoản mới \nhoặc đăng nhập để bắt đầu ngay bây giờ!"}
          </p>
          <div style={{ height: 28 }} />
          <NeuButton tone="welcomeCta" height={compact ? 50 : 54} onClick={() => router.push(Routes.authLogin)}>
            <span style={bhai(20, 700, "currentColor", -0.21)}>Bắt đầu</span>
          </NeuButton>
        </div>
      </SafeArea>
    </div>
  );
}
