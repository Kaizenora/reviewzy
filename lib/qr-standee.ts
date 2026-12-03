import QRCode from "qrcode";
import { jsPDF } from "jspdf";
import { Shop } from "@/types/shop";

export type StandeeSize = "a6" | "a5";
export type StandeeTheme = "cream" | "obsidian";

export const STANDEE_DIMENSIONS_MM: Record<StandeeSize, { w: number; h: number; label: string }> = {
  a6: { w: 105, h: 148, label: "A6 (105 × 148 mm)" },
  a5: { w: 148, h: 210, label: "A5 (148 × 210 mm)" },
};

// 300 DPI exact pixel sizes for print-ready output
export const STANDEE_DIMENSIONS_PX: Record<StandeeSize, { w: number; h: number }> = {
  a6: { w: 1240, h: 1748 },
  a5: { w: 1748, h: 2480 },
};

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  fill: string
) {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src || typeof Image === "undefined") {
      resolve(null);
      return;
    }
    const img = new Image();
    if (!src.startsWith("data:")) {
      img.crossOrigin = "anonymous";
    }
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Draws a crisp level-H QR code onto a 2D canvas with the shop logo centered
 * inside a safe quiet white badge (~19% width, well within Level H 30% recovery).
 */
export async function drawQrWithLogoOnCanvas(
  ctx: CanvasRenderingContext2D,
  options: {
    url: string;
    x: number;
    y: number;
    size: number;
    shop: Pick<Shop, "logoUrl" | "logoLetter" | "brandColor" | "name">;
    fgColor?: string;
    bgColor?: string;
  }
) {
  const {
    url,
    x,
    y,
    size,
    shop,
    fgColor = "#141210",
    bgColor = "#FFFFFF",
  } = options;

  const qr = QRCode.create(url, { errorCorrectionLevel: "H" });
  const moduleCount = qr.modules.size;
  const modules = qr.modules.data;

  // Use crisp integer module pixel sizing so modules never blur
  const cellSize = Math.floor(size / moduleCount);
  const actualQrSize = cellSize * moduleCount;
  const offsetX = x + Math.floor((size - actualQrSize) / 2);
  const offsetY = y + Math.floor((size - actualQrSize) / 2);

  // Fill QR background
  ctx.fillStyle = bgColor;
  ctx.fillRect(offsetX, offsetY, actualQrSize, actualQrSize);

  // Determine safe centered cutout in module grid (~19% of QR width)
  const holeModules = Math.max(5, Math.floor(moduleCount * 0.21));
  // Ensure holeModules aligns cleanly symmetrically around center
  const adjustedHoleModules =
    (moduleCount - holeModules) % 2 === 0 ? holeModules : holeModules - 1;
  const holeStart = Math.floor((moduleCount - adjustedHoleModules) / 2);
  const holeEnd = holeStart + adjustedHoleModules;

  // Draw QR modules excluding center safe margin
  ctx.fillStyle = fgColor;
  for (let row = 0; row < moduleCount; row++) {
    for (let col = 0; col < moduleCount; col++) {
      const inHole =
        row >= holeStart && row < holeEnd && col >= holeStart && col < holeEnd;
      if (inHole) continue;
      if (modules[row * moduleCount + col]) {
        ctx.fillRect(
          offsetX + col * cellSize,
          offsetY + row * cellSize,
          cellSize,
          cellSize
        );
      }
    }
  }

  // Draw centered logo badge inside the cleared safe margin
  const holePx = adjustedHoleModules * cellSize;
  const holeX = offsetX + holeStart * cellSize;
  const holeY = offsetY + holeStart * cellSize;
  const pad = Math.max(4, Math.round(holePx * 0.1));
  const badgeX = holeX + pad;
  const badgeY = holeY + pad;
  const badgeSize = holePx - pad * 2;
  const badgeRadius = Math.round(badgeSize * 0.22);

  // Crisp white halo behind logo badge
  ctx.save();
  drawRoundedRect(ctx, holeX, holeY, holePx, holePx, Math.round(holePx * 0.24));
  ctx.fillStyle = bgColor;
  ctx.fill();
  ctx.restore();

  const img = shop.logoUrl ? await loadImage(shop.logoUrl) : null;
  if (img) {
    ctx.save();
    drawRoundedRect(ctx, badgeX, badgeY, badgeSize, badgeSize, badgeRadius);
    ctx.clip();
    // Draw white base for transparent PNG logos
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(badgeX, badgeY, badgeSize, badgeSize);
    ctx.drawImage(img, badgeX, badgeY, badgeSize, badgeSize);
    ctx.restore();

    ctx.save();
    drawRoundedRect(ctx, badgeX, badgeY, badgeSize, badgeSize, badgeRadius);
    ctx.strokeStyle = "rgba(20, 18, 16, 0.12)";
    ctx.lineWidth = Math.max(1, Math.round(size * 0.004));
    ctx.stroke();
    ctx.restore();
  } else {
    ctx.save();
    drawRoundedRect(ctx, badgeX, badgeY, badgeSize, badgeSize, badgeRadius);
    ctx.fillStyle = shop.brandColor || "#B45309";
    ctx.fill();

    const letter = (shop.logoLetter || shop.name.charAt(0) || "R")
      .toUpperCase()
      .slice(0, 2);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = `700 ${Math.round(badgeSize * 0.52)}px Georgia, serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(letter, badgeX + badgeSize / 2, badgeY + badgeSize / 2 + badgeSize * 0.03);
    ctx.restore();
  }
}

/**
 * Generates a print-ready 300 DPI standee canvas (A6 or A5) matching the Cream / Obsidian design.
 */
export async function renderStandeeCanvas(options: {
  shop: Shop;
  qrUrl: string;
  size: StandeeSize;
  theme: StandeeTheme;
}): Promise<HTMLCanvasElement> {
  const { shop, qrUrl, size, theme } = options;
  const { w, h } = STANDEE_DIMENSIONS_PX[size];

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable");

  const isDark = theme === "obsidian";
  const palette = isDark
    ? {
        bg: "#12110F",
        outerBorder: "#3A3122",
        innerBorder: "#C59B5F",
        kicker: "#D4AF6E",
        title: "#FAF6EE",
        star: "#D4AF6E",
        rule: "rgba(212, 175, 110, 0.35)",
        headline: "#FAF6EE",
        qrPlate: "#FAF6EE",
        bracket: "#D4AF6E",
        steps: "#FAF6EE",
        sub: "#C7BFB3",
        footer: "#8E867A",
      }
    : {
        bg: "#FAF5EC",
        outerBorder: "#E5D8C3",
        innerBorder: "#DECBAE",
        kicker: "#B85A2B",
        title: "#181715",
        star: "#C6632D",
        rule: "#DECBAE",
        headline: "#181715",
        qrPlate: "#FFFFFF",
        bracket: "#C6632D",
        steps: "#181715",
        sub: "#6E655A",
        footer: "#8F8578",
      };

  const scale = w / 1240; // relative to A6 300 DPI baseline

  // 1. Background
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, w, h);

  // 2. Decorative double border frame
  const outerPad = Math.round(42 * scale);
  const innerPad = Math.round(62 * scale);

  ctx.save();
  drawRoundedRect(
    ctx,
    outerPad,
    outerPad,
    w - outerPad * 2,
    h - outerPad * 2,
    Math.round(36 * scale)
  );
  ctx.strokeStyle = palette.outerBorder;
  ctx.lineWidth = Math.max(2, Math.round(3 * scale));
  ctx.stroke();

  drawRoundedRect(
    ctx,
    innerPad,
    innerPad,
    w - innerPad * 2,
    h - innerPad * 2,
    Math.round(24 * scale)
  );
  ctx.strokeStyle = palette.innerBorder;
  ctx.lineWidth = Math.max(1.5, Math.round(1.8 * scale));
  ctx.stroke();
  ctx.restore();

  const cx = w / 2;

  // 3. Category / Location tracked kicker
  const kickerText = (shop.category || shop.location || "VALUED GUESTS")
    .toUpperCase()
    .slice(0, 36);
  ctx.save();
  ctx.fillStyle = palette.kicker;
  ctx.font = `700 ${Math.round(26 * scale)}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  // Manual letter spacing for crisp uppercase print look
  drawSpacedText(ctx, kickerText, cx, Math.round(145 * scale), Math.round(7 * scale));
  ctx.restore();

  // 4. Shop Name
  ctx.save();
  ctx.fillStyle = palette.title;
  const nameLen = shop.name.length;
  const nameFontSize =
    nameLen > 24
      ? Math.round(54 * scale)
      : nameLen > 16
      ? Math.round(66 * scale)
      : Math.round(78 * scale);
  ctx.font = `700 ${nameFontSize}px Georgia, "Times New Roman", serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const maxNameWidth = w - Math.round(220 * scale);
  ctx.fillText(shop.name, cx, Math.round(238 * scale), maxNameWidth);
  ctx.restore();

  // 5. Flanking rules + 5 Stars
  const starsY = Math.round(326 * scale);
  const starSpacing = Math.round(46 * scale);
  for (let i = -2; i <= 2; i++) {
    drawStar(
      ctx,
      cx + i * starSpacing,
      starsY,
      Math.round(18 * scale),
      Math.round(8 * scale),
      palette.star
    );
  }
  ctx.save();
  ctx.strokeStyle = palette.rule;
  ctx.lineWidth = Math.max(1.5, Math.round(2 * scale));
  ctx.beginPath();
  ctx.moveTo(Math.round(220 * scale), starsY);
  ctx.lineTo(cx - Math.round(145 * scale), starsY);
  ctx.moveTo(cx + Math.round(145 * scale), starsY);
  ctx.lineTo(w - Math.round(220 * scale), starsY);
  ctx.stroke();
  ctx.restore();

  // 6. Editorial Headline
  ctx.save();
  ctx.fillStyle = palette.headline;
  ctx.font = `italic 700 ${Math.round(52 * scale)}px Georgia, "Times New Roman", serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("Enjoyed your visit?", cx, Math.round(430 * scale));
  ctx.fillText("Share your experience.", cx, Math.round(496 * scale));
  ctx.restore();

  // 7. White / Cream QR Plate + Corner Viewfinder Brackets
  const plateSize = Math.round(650 * scale);
  const plateX = cx - plateSize / 2;
  const plateY = Math.round(590 * scale);
  const plateRadius = Math.round(44 * scale);

  // Subtle drop shadow under QR plate
  ctx.save();
  ctx.shadowColor = isDark ? "rgba(0,0,0,0.45)" : "rgba(24,23,21,0.08)";
  ctx.shadowBlur = Math.round(28 * scale);
  ctx.shadowOffsetY = Math.round(10 * scale);
  drawRoundedRect(ctx, plateX, plateY, plateSize, plateSize, plateRadius);
  ctx.fillStyle = palette.qrPlate;
  ctx.fill();
  ctx.restore();

  // Viewfinder brackets around plate
  const bGap = Math.round(28 * scale);
  const bLen = Math.round(56 * scale);
  const bRad = Math.round(28 * scale);
  const bx1 = plateX - bGap;
  const by1 = plateY - bGap;
  const bx2 = plateX + plateSize + bGap;
  const by2 = plateY + plateSize + bGap;

  ctx.save();
  ctx.strokeStyle = palette.bracket;
  ctx.lineWidth = Math.max(3, Math.round(4.5 * scale));
  ctx.lineCap = "round";

  // Top-left
  ctx.beginPath();
  ctx.moveTo(bx1, by1 + bLen);
  ctx.lineTo(bx1, by1 + bRad);
  ctx.arcTo(bx1, by1, bx1 + bRad, by1, bRad);
  ctx.lineTo(bx1 + bLen, by1);
  ctx.stroke();

  // Top-right
  ctx.beginPath();
  ctx.moveTo(bx2 - bLen, by1);
  ctx.lineTo(bx2 - bRad, by1);
  ctx.arcTo(bx2, by1, bx2, by1 + bRad, bRad);
  ctx.lineTo(bx2, by1 + bLen);
  ctx.stroke();

  // Bottom-left
  ctx.beginPath();
  ctx.moveTo(bx1, by2 - bLen);
  ctx.lineTo(bx1, by2 - bRad);
  ctx.arcTo(bx1, by2, bx1 + bRad, by2, bRad);
  ctx.lineTo(bx1 + bLen, by2);
  ctx.stroke();

  // Bottom-right
  ctx.beginPath();
  ctx.moveTo(bx2 - bLen, by2);
  ctx.lineTo(bx2 - bRad, by2);
  ctx.arcTo(bx2, by2, bx2, by2 - bRad, bRad);
  ctx.lineTo(bx2, by2 - bLen);
  ctx.stroke();
  ctx.restore();

  // 8. Draw crisp level-H QR with centered shop logo
  const qrPad = Math.round(52 * scale);
  await drawQrWithLogoOnCanvas(ctx, {
    url: qrUrl,
    x: plateX + qrPad,
    y: plateY + qrPad,
    size: plateSize - qrPad * 2,
    shop,
    fgColor: "#141210",
    bgColor: palette.qrPlate,
  });

  // 9. Action Line & Subtitle
  ctx.save();
  ctx.fillStyle = palette.steps;
  ctx.font = `700 ${Math.round(30 * scale)}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  drawSpacedText(ctx, "SCAN · PICK · POST", cx, Math.round(1358 * scale), Math.round(8 * scale));

  ctx.fillStyle = palette.sub;
  ctx.font = `500 ${Math.round(28 * scale)}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
  ctx.fillText(
    "Scan and share your experience on Google",
    cx,
    Math.round(1420 * scale)
  );
  ctx.restore();

  // 10. Footer Watermark
  ctx.save();
  ctx.fillStyle = palette.footer;
  ctx.font = `600 ${Math.round(22 * scale)}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  drawSpacedText(ctx, "THANK YOU FOR VISITING", cx, Math.round(1585 * scale), Math.round(6 * scale));
  ctx.restore();

  return canvas;
}

function drawSpacedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  y: number,
  spacing: number
) {
  const chars = text.split("");
  const widths = chars.map((c) => ctx.measureText(c).width);
  const totalWidth =
    widths.reduce((acc, w) => acc + w, 0) + spacing * Math.max(0, chars.length - 1);
  let cursorX = cx - totalWidth / 2;
  const prevAlign = ctx.textAlign;
  ctx.textAlign = "left";
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], cursorX, y);
    cursorX += widths[i] + spacing;
  }
  ctx.textAlign = prevAlign;
}

export async function downloadStandeePng(options: {
  shop: Shop;
  qrUrl: string;
  size: StandeeSize;
  theme: StandeeTheme;
}) {
  const canvas = await renderStandeeCanvas(options);
  const blob: Blob = await new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("PNG generation failed"))),
      "image/png"
    );
  });

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${options.shop.slug}-standee-${options.size}-${options.theme}.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function downloadStandeePdf(options: {
  shop: Shop;
  qrUrl: string;
  size: StandeeSize;
  theme: StandeeTheme;
}) {
  const canvas = await renderStandeeCanvas(options);
  const imgData = canvas.toDataURL("image/png");
  const mm = STANDEE_DIMENSIONS_MM[options.size];

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: [mm.w, mm.h],
    compress: true,
  });

  doc.addImage(imgData, "PNG", 0, 0, mm.w, mm.h, undefined, "FAST");
  doc.save(`${options.shop.slug}-standee-${options.size}-${options.theme}.pdf`);
}
