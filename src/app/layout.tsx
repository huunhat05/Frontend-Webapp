import type { Metadata, Viewport } from "next";
import { baloo2, balooBhai2, fredoka, inter } from "./fonts";
import { Providers } from "./providers";
import "./globals.css";
import { Colors } from "@/lib/colors";

export const metadata: Metadata = {
  title: "Snaf",
  description: "Snaf - Theo dõi dinh dưỡng và ăn uống thông minh cùng AI.",
  manifest: "/manifest.json",
  icons: { icon: "/favicon.png", apple: "/icons/Icon-192.png" },
  appleWebApp: { capable: true, title: "Snaf", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: Colors.brandTop,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className={`${inter.variable} ${baloo2.variable} ${balooBhai2.variable} ${fredoka.variable}`}>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
