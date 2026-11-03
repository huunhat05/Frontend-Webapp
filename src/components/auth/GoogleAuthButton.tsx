"use client";

// Port của widgets/auth/google_auth_button.dart (nhánh web): khung neu chứa nút
// "Continue with Google" do Google Identity Services render sẵn (cao ~40px,
// pill, outline, rộng clamp(200..400)). Hiện vòng xoay khi đang đăng nhập hoặc
// khi script chưa sẵn sàng. Người dùng đóng popup = im lặng (GIS không gọi callback).

import { useEffect, useRef, useState } from "react";
import Script from "next/script";
import { NeuSurface, Spinner } from "@/components/neu";
import { GOOGLE_CLIENT_ID } from "@/lib/api/client";
import { NeuDepth, NeuTones } from "@/lib/neu";
import { Colors } from "@/lib/colors";

/** Lấy email từ payload của Google ID token (base64url, không dùng thư viện). */
export function decodeJwtEmail(idToken: string): string | null {
  try {
    const payload = idToken.split(".")[1];
    if (!payload) return null;
    const b64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
    const json = new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
    const email = (JSON.parse(json) as { email?: unknown }).email;
    return typeof email === "string" ? email : null;
  } catch {
    return null;
  }
}

// GIS chỉ nên initialize một lần: callback luôn trỏ tới handler mới nhất.
let gisInitialized = false;
let latestHandler: ((idToken: string) => void) | null = null;

export function GoogleAuthButton({
  onCredential,
  onError,
  isLoading,
  compact,
}: {
  onCredential: (idToken: string, email: string | null) => void;
  onError: (message: string) => void;
  isLoading: boolean;
  compact: boolean;
}) {
  const height = compact ? 48 : 52;
  const depth = compact ? NeuDepth.m : NeuDepth.l;
  const [ready, setReady] = useState(false);
  const [width, setWidth] = useState(0);
  const frameRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLDivElement>(null);

  // Luôn dùng callback mới nhất mà không phải initialize lại.
  const credentialRef = useRef(onCredential);
  const errorRef = useRef(onError);
  useEffect(() => {
    credentialRef.current = onCredential;
    errorRef.current = onError;
  });

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(Math.round(el.clientWidth)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!ready || width <= 0) return;
    const gsi = window.google?.accounts.id;
    const target = btnRef.current;
    if (!gsi || !target) return;
    try {
      latestHandler = (idToken) => credentialRef.current(idToken, decodeJwtEmail(idToken));
      if (!gisInitialized) {
        gsi.initialize({
          client_id: GOOGLE_CLIENT_ID,
          ux_mode: "popup",
          callback: (r) => {
            if (r.credential) latestHandler?.(r.credential);
          },
        });
        gisInitialized = true;
      }
      target.replaceChildren();
      gsi.renderButton(target, {
        type: "standard",
        theme: "outline",
        size: "large",
        text: "continue_with",
        shape: "pill",
        width: Math.min(400, Math.max(200, Math.floor(width - 24))),
      });
    } catch {
      errorRef.current("Không khởi tạo được đăng nhập Google.");
    }
  }, [ready, width]);

  const showSpinner = isLoading || !ready;
  return (
    <>
      <Script
        id="google-gsi-client"
        src="https://accounts.google.com/gsi/client"
        strategy="afterInteractive"
        onReady={() => setReady(true)}
        onError={() => errorRef.current("Không khởi tạo được đăng nhập Google.")}
      />
      <NeuSurface
        ref={frameRef}
        tone={NeuTones.authWhite}
        radius={height / 2}
        depth={depth}
        height={height}
        className="flex items-center justify-center"
        role="group"
        aria-label="Đăng nhập với Google"
      >
        {showSpinner && <Spinner size={22} color={Colors.violetInk} stroke={2.5} />}
        <div ref={btnRef} style={{ height: 40, display: showSpinner ? "none" : "flex", alignItems: "center", justifyContent: "center" }} />
      </NeuSurface>
    </>
  );
}
