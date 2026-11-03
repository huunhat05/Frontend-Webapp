// Ảnh PNG "phiếu chuyển khoản" để tải về máy — port qr_image_export.dart:
// mã QR + số tiền + thông tin chuyển khoản. App ngân hàng quét QR từ ảnh;
// phần chữ để người dùng đối chiếu khi mở lại ảnh sau.
//
// Vẽ thẳng bằng canvas (không chụp DOM) nên ảnh luôn nét, có lề trắng quanh
// QR. Ưu tiên tự vẽ từ chuỗi VietQR; ảnh QR dự phòng của backend là ảnh khác
// origin nên chỉ dùng được khi server cho CORS (không thì canvas bị "bẩn").

import { BILLING, localDeadline, type CheckoutSession } from "@/lib/api/models";
import { formatVnd } from "@/lib/format";
import { Colors } from "@/lib/colors";

const WIDTH = 360;
const PAD = 28;
const QR_SIZE = 264;
const SCALE = 3; // 1080px chiều ngang
const LABEL_W = 104;

export const canExportQr = (s: CheckoutSession) => !!s.qrPayload?.trim() || !!s.qrImageUrl?.trim();

type QrSource = { kind: "modules"; count: number; isDark: (r: number, c: number) => boolean } | { kind: "image"; img: HTMLImageElement };

async function loadQr(s: CheckoutSession): Promise<QrSource> {
  const payload = s.qrPayload?.trim();
  if (payload) {
    const { default: qrcode } = await import("qrcode-generator");
    qrcode.stringToBytes = qrcode.stringToBytesFuncs["UTF-8"];
    const qr = qrcode(0, "M");
    qr.addData(payload, "Byte");
    qr.make();
    return { kind: "modules", count: qr.getModuleCount(), isDark: (r, c) => qr.isDark(r, c) };
  }
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.decoding = "async";
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), 15000);
    img.onload = () => (clearTimeout(timer), resolve());
    img.onerror = () => (clearTimeout(timer), reject(new Error("load")));
    img.src = s.qrImageUrl!;
  });
  return { kind: "image", img };
}

/** Tên font thật của next/font (biến --nf-*), kèm font dự phòng. */
function fontFamilies() {
  const cs = getComputedStyle(document.body);
  const inter = cs.getPropertyValue("--nf-inter").trim();
  const baloo = cs.getPropertyValue("--nf-baloo2").trim();
  return {
    inter: inter ? `${inter}, system-ui, sans-serif` : "system-ui, sans-serif",
    baloo: baloo ? `${baloo}, ${inter || "system-ui"}, sans-serif` : "system-ui, sans-serif",
  };
}

/** Ngắt dòng theo từ cho vừa maxWidth (từ quá dài thì để nguyên). */
function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  for (const para of text.split("\n")) {
    let line = "";
    for (const word of para.split(" ")) {
      const next = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(next).width > maxWidth) {
        lines.push(line);
        line = word;
      } else {
        line = next;
      }
    }
    lines.push(line);
  }
  return lines;
}

interface Block {
  font: string;
  color: string;
  lineHeight: number;
  lines: string[];
}

export async function renderQrPng(s: CheckoutSession): Promise<Blob> {
  const qr = await loadQr(s);
  const f = fontFamilies();
  const fonts = {
    title: `700 20px ${f.baloo}`,
    amount: `800 30px ${f.baloo}`,
    muted: `400 12.5px ${f.inter}`,
    value: `700 13.5px ${f.inter}`,
    footer: `400 11px ${f.inter}`,
  };
  // measureText đo bằng font đã nạp — chưa nạp thì chờ (lỗi thì dùng font dự phòng).
  try {
    await Promise.all(Object.values(fonts).map((font) => document.fonts.load(font, "Đđ0")));
  } catch {}

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  const contentW = WIDTH - PAD * 2;
  const block = (font: string, color: string, lineHeight: number, text: string, maxW = contentW): Block => {
    ctx.font = font;
    return { font, color, lineHeight, lines: wrap(ctx, text, maxW) };
  };
  const blockH = (b: Block) => b.lines.length * b.lineHeight;

  const title = block(fonts.title, Colors.plumInk, 28, `Snaf Pro · ${BILLING[s.cycle].label}`);
  const subtitle = block(fonts.muted, Colors.plumMuted, 18, "Quét mã bằng app ngân hàng để thanh toán");
  const amount = block(fonts.amount, Colors.secondary, 32, formatVnd(s.amount));
  const rows = (
    [
      ["Ngân hàng", s.bankName, false],
      ["Số tài khoản", s.accountNumber, false],
      ["Chủ tài khoản", s.accountName, false],
      ["Nội dung", s.transferNote, true],
    ] as const
  )
    .filter(([, v]) => v)
    .map(([label, value, hl]) => ({
      label: block(fonts.muted, Colors.plumMuted, 18, label, LABEL_W),
      value: block(fonts.value, hl ? Colors.secondary : Colors.plumInk, 19, value!, contentW - LABEL_W),
    }));
  const deadline = localDeadline(s);
  const two = (n: number) => String(n).padStart(2, "0");
  const deadlineText = `${two(deadline.getHours())}:${two(deadline.getMinutes())}, ${two(deadline.getDate())}/${two(deadline.getMonth() + 1)}/${deadline.getFullYear()}`;
  const footer = block(fonts.footer, Colors.plumMuted, 15.5, `Mã hết hạn lúc ${deadlineText}\nGiữ nguyên nội dung khi chuyển khoản`);

  const ROW_GAP = 10;
  const rowH = (r: (typeof rows)[number]) => Math.max(blockH(r.label), blockH(r.value));
  const rowsH = rows.reduce((h, r) => h + rowH(r) + ROW_GAP * 2, 0);
  const height =
    PAD + blockH(title) + 4 + blockH(subtitle) + 20 + QR_SIZE + 20 + blockH(amount) + (rows.length ? 18 + rowsH : 0) + 16 + blockH(footer) + PAD;

  canvas.width = WIDTH * SCALE;
  canvas.height = Math.ceil(height * SCALE);
  ctx.scale(SCALE, SCALE);
  ctx.fillStyle = Colors.white;
  ctx.fillRect(0, 0, WIDTH, height);
  ctx.textBaseline = "middle";

  const draw = (b: Block, x: number, y: number, align: CanvasTextAlign) => {
    ctx.font = b.font;
    ctx.fillStyle = b.color;
    ctx.textAlign = align;
    b.lines.forEach((line, i) => ctx.fillText(line, x, y + i * b.lineHeight + b.lineHeight / 2));
  };

  let y = PAD;
  draw(title, WIDTH / 2, y, "center");
  y += blockH(title) + 4;
  draw(subtitle, WIDTH / 2, y, "center");
  y += blockH(subtitle) + 20;

  const qrLeft = (WIDTH - QR_SIZE) / 2;
  if (qr.kind === "modules") {
    // Làm tròn theo pixel thật để các ô QR liền nhau, không có khe mờ.
    const cell = Math.floor((QR_SIZE * SCALE) / qr.count) / SCALE;
    const off = (QR_SIZE - cell * qr.count) / 2;
    ctx.fillStyle = Colors.plumInk;
    for (let r = 0; r < qr.count; r++) {
      for (let c = 0; c < qr.count; c++) {
        if (qr.isDark(r, c)) ctx.fillRect(qrLeft + off + c * cell, y + off + r * cell, cell, cell);
      }
    }
  } else {
    // Ảnh dự phòng có thể không có lề trắng riêng → chừa thêm lề.
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(qr.img, qrLeft + 12, y + 12, QR_SIZE - 24, QR_SIZE - 24);
  }
  y += QR_SIZE + 20;
  draw(amount, WIDTH / 2, y, "center");
  y += blockH(amount);

  if (rows.length) {
    y += 18;
    ctx.fillStyle = Colors.lavenderDivider;
    rows.forEach((r, i) => {
      const h = rowH(r);
      if (i > 0) ctx.fillRect(PAD, y - 0.5, contentW, 1);
      y += ROW_GAP;
      draw(r.label, PAD, y + (h - blockH(r.label)) / 2, "left");
      draw(r.value, WIDTH - PAD, y + (h - blockH(r.value)) / 2, "right");
      ctx.fillStyle = Colors.lavenderDivider;
      y += h + ROW_GAP;
    });
  }
  y += 16;
  draw(footer, WIDTH / 2, y, "center");

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob"))), "image/png"),
  );
}

const isIOS = () =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

/**
 * Đưa ảnh về máy. iOS: tải bằng <a download> chỉ vào app Tệp, app ngân hàng
 * lại chọn ảnh từ Ảnh → mở bảng chia sẻ (có "Lưu hình ảnh"). Còn lại: tải
 * file thường (Android vào Downloads, thư viện ảnh vẫn thấy).
 * Trả "cancelled" khi người dùng đóng bảng chia sẻ.
 */
export async function saveQrImage(blob: Blob, fileName: string): Promise<"saved" | "shared" | "cancelled"> {
  const file = new File([blob], fileName, { type: "image/png" });
  if (isIOS() && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return "shared";
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return "cancelled";
      // Chia sẻ lỗi (vd mất user activation sau await) → tải file thường.
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return "saved";
}
