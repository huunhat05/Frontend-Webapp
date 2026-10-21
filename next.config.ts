import type { NextConfig } from "next";

// Xuất web tĩnh (thư mục out/) để host trên Cloudflare Pages như bản Flutter web.
// Mọi trang là client-side; dữ liệu lấy từ backend qua NEXT_PUBLIC_API_BASE_URL.
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: false,
  images: { unoptimized: true },
  reactStrictMode: true,
};

export default nextConfig;
