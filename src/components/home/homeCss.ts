// CSS cho animation xuất hiện lần đầu + skeleton của trang chủ.

/** Animation xuất hiện lần đầu + skeleton (CSS thuần). Tắt hẳn khi người dùng giảm chuyển động. */
export const HOME_CSS = `
@keyframes home-in { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
@keyframes home-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.55; } }
.home-in { animation: home-in 360ms cubic-bezier(0.215, 0.61, 0.355, 1) both; }
.home-skel { background: #EAE6F2; animation: home-pulse 1.4s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) {
  .home-in, .home-skel { animation: none !important; }
  .home-t { transition: none !important; }
}
`;
