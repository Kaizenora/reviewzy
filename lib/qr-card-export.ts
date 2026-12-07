import { Shop } from "@/types/shop";
import { LuxuryCardTheme } from "@/lib/qr-preferences";

/**
 * Resize and compress an uploaded logo image client-side so it stores cleanly
 * in Supabase & localStorage (typically 15–80 KB) without losing sharpness.
 */
export async function optimizeLogoFile(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Please select an image file (PNG, JPG, WebP, or SVG).");
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error("Image must be smaller than 5 MB.");
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.readAsDataURL(file);
  });

  // Load into an HTMLImageElement to resize cleanly onto a max 512x512 canvas
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("Invalid or unsupported image file."));
    el.src = dataUrl;
  });

  const maxDim = 512;
  const srcW = img.naturalWidth || maxDim;
  const srcH = img.naturalHeight || maxDim;
  const ratio = Math.min(1, maxDim / Math.max(srcW, srcH));
  const targetW = Math.max(1, Math.round(srcW * ratio));
  const targetH = Math.max(1, Math.round(srcH * ratio));

  const canvas = document.createElement("canvas");
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext("2d");
  if (!ctx) return dataUrl;

  ctx.clearRect(0, 0, targetW, targetH);
  ctx.drawImage(img, 0, 0, targetW, targetH);

  // Use PNG when transparency might exist or file is small; fallback to JPEG if PNG is large
  const pngUrl = canvas.toDataURL("image/png");
  if (pngUrl.length <= 220_000) {
    return pngUrl;
  }
  const webpUrl = canvas.toDataURL("image/webp", 0.9);
  if (webpUrl.startsWith("data:image/webp") && webpUrl.length < pngUrl.length) {
    return webpUrl;
  }
  return pngUrl;
}

const PALETTES = {
  dark: {
    bg: "#141414",
    gold: "#C9A45A",
    goldMuted: "#A98744",
    sideDiamond: "rgba(201, 164, 90, 0.14)",
    title: "#C9A45A",
    italic: "#F4EFE4",
    address: "#D6D1C6",
    googleText: "#EFECE4",
    powered: "#B9954D",
    logoBg: "#1A1917",
  },
  light: {
    bg: "#FAF6EC",
    gold: "#A68238",
    goldMuted: "#B89347",
    sideDiamond: "rgba(166, 130, 56, 0.16)",
    title: "#9C7830",
    italic: "#1C1B18",
    address: "#3E3931",
    googleText: "#1C1B18",
    powered: "#9C7830",
    logoBg: "#FAF6EC",
  },
} as const;

function getFontFamilyFromCssVar(varName: string, fallback: string): string {
  if (typeof window === "undefined") return fallback;
  const val = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
  return val ? `${val}, ${fallback}` : fallback;
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): { lines: string[]; fits: boolean } {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return { lines: [], fits: true };

  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (!current) {
        return { lines: [word], fits: false };
      }
      lines.push(current);
      current = word;
      if (lines.length >= maxLines) {
        return { lines, fits: false };
      }
    }
  }
  if (current) lines.push(current);
  return { lines, fits: lines.length <= maxLines };
}

function fitTextBlock(
  ctx: CanvasRenderingContext2D,
  text: string,
  startSize: number,
  minSize: number,
  maxWidth: number,
  maxLines: number,
  fontBuilder: (size: number) => string
): { fontSize: number; lines: string[]; fits: boolean } {
  if (maxLines === 1) {
    const clean = text.trim();
    for (let size = startSize; size >= minSize; size -= 2) {
      ctx.font = fontBuilder(size);
      if (ctx.measureText(clean).width <= maxWidth) {
        return { fontSize: size, lines: [clean], fits: true };
      }
    }
    ctx.font = fontBuilder(minSize);
    return { fontSize: minSize, lines: [clean], fits: false };
  }

  for (let size = startSize; size >= minSize; size -= 2) {
    ctx.font = fontBuilder(size);
    const res = wrapLines(ctx, text, maxWidth, maxLines);
    if (res.fits && res.lines.every((l) => ctx.measureText(l).width <= maxWidth)) {
      return { fontSize: size, lines: res.lines, fits: true };
    }
  }
  ctx.font = fontBuilder(minSize);
  const fallback = wrapLines(ctx, text, maxWidth, maxLines);
  return { fontSize: minSize, lines: fallback.lines.slice(0, maxLines), fits: false };
}

function drawDiamond(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number
) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - ry);
  ctx.lineTo(cx + rx, cy);
  ctx.lineTo(cx, cy + ry);
  ctx.lineTo(cx - rx, cy);
  ctx.closePath();
  ctx.stroke();
}

function drawCornerSet(
  ctx: CanvasRenderingContext2D,
  gold: string,
  flipX: boolean,
  flipY: boolean
) {
  ctx.save();
  ctx.translate(flipX ? 740 : 0, flipY ? 1050 : 0);
  ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);

  ctx.strokeStyle = gold;
  ctx.lineWidth = 1.05;

  // L-bracket
  ctx.beginPath();
  ctx.moveTo(50, 152);
  ctx.lineTo(50, 50);
  ctx.lineTo(152, 50);
  ctx.stroke();

  ctx.save();
  ctx.globalAlpha = 0.65;
  ctx.beginPath();
  ctx.moveTo(56, 118);
  ctx.lineTo(56, 56);
  ctx.lineTo(118, 56);
  ctx.stroke();
  ctx.restore();

  // Top & side diamond lattices
  ctx.lineWidth = 0.95;
  for (const cx of [62, 74, 86, 98, 110]) {
    drawDiamond(ctx, cx, 60, 5, 5);
  }
  for (const cy of [72, 84, 96, 108]) {
    drawDiamond(ctx, 60, cy, 5, 5);
  }

  // Sunburst rays
  ctx.save();
  ctx.globalAlpha = 0.7;
  ctx.lineWidth = 0.75;
  for (const [tx, ty] of [
    [128, 78],
    [118, 96],
    [104, 112],
    [84, 124],
  ]) {
    ctx.beginPath();
    ctx.moveTo(58, 58);
    ctx.lineTo(tx, ty);
    ctx.stroke();
  }
  ctx.restore();

  ctx.restore();
}

function drawGoogleG(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number) {
  // White badge circle
  ctx.save();
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();

  const scale = (radius * 1.45) / 48;
  ctx.translate(cx - 24 * scale, cy - 24 * scale);
  ctx.scale(scale, scale);

  const paths: Array<{ color: string; d: string }> = [
    {
      color: "#EA4335",
      d: "M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z",
    },
    {
      color: "#4285F4",
      d: "M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z",
    },
    {
      color: "#FBBC05",
      d: "M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z",
    },
    {
      color: "#34A853",
      d: "M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z",
    },
  ];

  for (const item of paths) {
    ctx.fillStyle = item.color;
    ctx.fill(new Path2D(item.d));
  }
  ctx.restore();
}

/**
 * Renders the 300-DPI A5 card (1748x2480 px) onto a canvas element.
 */
export async function renderLuxuryQrCardCanvas(
  shop: Shop,
  theme: LuxuryCardTheme,
  qrSourceCanvas: HTMLCanvasElement
): Promise<HTMLCanvasElement> {
  if (typeof document !== "undefined" && document.fonts?.ready) {
    await document.fonts.ready;
  }

  const width = 1748; // 148mm at 300 DPI
  const height = 2480; // 210mm at 300 DPI
  const scale = width / 740;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable.");

  const p = PALETTES[theme];
  const serifFont = getFontFamilyFromCssVar("--font-playfair", "Georgia, serif");
  const sansFont = getFontFamilyFromCssVar("--font-inter", "system-ui, sans-serif");

  ctx.save();
  ctx.scale(scale, scale);

  // 1. Background
  ctx.fillStyle = p.bg;
  ctx.fillRect(0, 0, 740, 1050);

  // 2. Double gold frame
  ctx.strokeStyle = p.gold;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(22, 22, 696, 1006);

  ctx.save();
  ctx.globalAlpha = 0.85;
  ctx.lineWidth = 1;
  ctx.strokeRect(34, 34, 672, 982);
  ctx.restore();

  // 3. 4 Symmetrical corner ornaments
  drawCornerSet(ctx, p.gold, false, false);
  drawCornerSet(ctx, p.gold, true, false);
  drawCornerSet(ctx, p.gold, false, true);
  drawCornerSet(ctx, p.gold, true, true);

  // 4. Side diamond columns (9 per side)
  ctx.strokeStyle = p.sideDiamond;
  ctx.fillStyle = p.sideDiamond;
  ctx.lineWidth = 1;
  for (const x of [95, 645]) {
    for (const y of [245, 315, 385, 455, 525, 595, 665, 735, 805]) {
      drawDiamond(ctx, x, y, 18, 22);
      ctx.beginPath();
      ctx.arc(x, y, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Prominent elongated side diamonds
  ctx.save();
  ctx.strokeStyle = p.gold;
  ctx.globalAlpha = 0.8;
  ctx.lineWidth = 1.2;
  drawDiamond(ctx, 154, 618, 9, 38);
  drawDiamond(ctx, 586, 618, 9, 38);
  ctx.restore();

  // 5. Auto-fitted Shop Name & Short Address (no logo medallion, centered inside y=[82, 256])
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  let fittedName = fitTextBlock(
    ctx,
    shop.name,
    52,
    36,
    512,
    1,
    (sz) => `600 ${sz}px ${serifFont}`
  );
  if (!fittedName.fits) {
    fittedName = fitTextBlock(
      ctx,
      shop.name,
      40,
      26,
      512,
      2,
      (sz) => `600 ${sz}px ${serifFont}`
    );
  }
  const nameLineHeight = fittedName.fontSize * 1.12;
  const hasAddress = Boolean(shop.location?.trim());
  const fittedAddr = hasAddress
    ? fitTextBlock(
        ctx,
        shop.location.trim(),
        21,
        14,
        500,
        2,
        (sz) => `400 ${sz}px ${sansFont}`
      )
    : { fontSize: 18, lines: [], fits: true };
  const addrLineHeight = fittedAddr.fontSize * 1.26;

  const gapBetweenNameAndAddr = fittedAddr.lines.length > 0 ? 12 : 0;
  const totalHeaderHeight =
    fittedName.lines.length * nameLineHeight +
    gapBetweenNameAndAddr +
    fittedAddr.lines.length * addrLineHeight;
  const bandCenterY = 172;
  const minTopY = 88;
  let cursorY = Math.max(
    minTopY + nameLineHeight / 2,
    bandCenterY - totalHeaderHeight / 2 + nameLineHeight / 2
  );

  ctx.fillStyle = p.title;
  ctx.font = `600 ${fittedName.fontSize}px ${serifFont}`;
  for (const line of fittedName.lines) {
    ctx.fillText(line, 370, cursorY);
    cursorY += nameLineHeight;
  }

  if (fittedAddr.lines.length > 0) {
    cursorY += gapBetweenNameAndAddr - (nameLineHeight - addrLineHeight) / 2;
    ctx.fillStyle = p.address;
    ctx.font = `400 ${fittedAddr.fontSize}px ${sansFont}`;
    for (const line of fittedAddr.lines) {
      ctx.fillText(line, 370, cursorY);
      cursorY += addrLineHeight;
    }
  }

  // 6. Top Diamond Divider (y = 268)
  ctx.save();
  ctx.strokeStyle = p.gold;
  ctx.globalAlpha = 0.75;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(238, 268);
  ctx.lineTo(361, 268);
  ctx.moveTo(379, 268);
  ctx.lineTo(502, 268);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.lineWidth = 1.15;
  drawDiamond(ctx, 370, 268, 7, 7);
  ctx.restore();

  // 7. "Scan &" + "Review Us" + Google G row
  ctx.fillStyle = p.italic;
  ctx.font = `italic 400 34px ${serifFont}`;
  ctx.fillText("Scan &", 370, 322);

  ctx.fillStyle = p.title;
  ctx.font = `600 53px ${serifFont}`;
  ctx.fillText("Review Us", 370, 368);

  // Google G + "Review us on Google"
  const googleText = "Review us on Google";
  ctx.font = `400 20px ${serifFont}`;
  const gTextWidth = ctx.measureText(googleText).width;
  const gIconDiameter = 28;
  const gGap = 11;
  const totalRowW = gIconDiameter + gGap + gTextWidth;
  const rowStartX = 370 - totalRowW / 2;

  drawGoogleG(ctx, rowStartX + gIconDiameter / 2, 420, gIconDiameter / 2);

  ctx.fillStyle = p.googleText;
  ctx.textAlign = "left";
  ctx.fillText(googleText, rowStartX + gIconDiameter + gGap, 421);
  ctx.textAlign = "center";

  // 9. QR Code inside gold-framed white box
  const boxSize = 344;
  const boxX = 370 - boxSize / 2;
  const boxY = 448;

  ctx.strokeStyle = p.gold;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(boxX, boxY, boxSize, boxSize);

  const wellPad = 10;
  const wellSize = boxSize - wellPad * 2;
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(boxX + wellPad, boxY + wellPad, wellSize, wellSize);

  const qrInset = 22;
  const qrDrawSize = wellSize - qrInset * 2;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(
    qrSourceCanvas,
    boxX + wellPad + qrInset,
    boxY + wellPad + qrInset,
    qrDrawSize,
    qrDrawSize
  );
  ctx.restore();

  // 10. Bottom Diamond Divider (y = 846)
  ctx.save();
  ctx.strokeStyle = p.gold;
  ctx.globalAlpha = 0.75;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(238, 846);
  ctx.lineTo(361, 846);
  ctx.moveTo(379, 846);
  ctx.lineTo(502, 846);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.lineWidth = 1.15;
  drawDiamond(ctx, 370, 846, 7, 7);
  ctx.restore();

  // 11. Tagline "Review smartly in less than 10 seconds" + "powered by Reviewzy"
  const taglineText = "Review smartly in less than 10 seconds";
  const fittedTagline = fitTextBlock(
    ctx,
    taglineText,
    23,
    15,
    480,
    1,
    (sz) => `italic 400 ${sz}px ${serifFont}`
  );
  ctx.fillStyle = p.italic;
  ctx.font = `italic 400 ${fittedTagline.fontSize}px ${serifFont}`;
  ctx.fillText(taglineText, 370, 892);

  ctx.fillStyle = p.powered;
  ctx.font = `500 15px ${sansFont}`;
  ctx.fillText("p o w e r e d   b y   R e v i e w z y", 370, 926);

  ctx.restore();
  return canvas;
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function downloadLuxuryQrPng(
  shop: Shop,
  theme: LuxuryCardTheme,
  qrSourceCanvas: HTMLCanvasElement
): Promise<void> {
  const canvas = await renderLuxuryQrCardCanvas(shop, theme, qrSourceCanvas);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), "image/png")
  );
  if (!blob) throw new Error("Failed to encode PNG.");
  triggerBlobDownload(blob, `${shop.slug}-qr-card-${theme}.png`);
}

/**
 * Generates a single-page A5 (148mm x 210mm = 419.53 x 595.28 pt) PDF
 * embedding the 300-DPI JPEG render with zero external PDF dependencies.
 */
function buildA5PdfFromJpeg(
  jpegBytes: Uint8Array,
  imgWidth: number,
  imgHeight: number
): Blob {
  // A5 in PDF points (1 inch = 72 pt, 148mm = 419.5276 pt, 210mm = 595.2756 pt)
  const pageW = 419.53;
  const pageH = 595.28;

  const enc = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0];
  let byteLen = 0;

  const pushStr = (s: string) => {
    const b = enc.encode(s);
    chunks.push(b);
    byteLen += b.length;
  };
  const pushBytes = (b: Uint8Array) => {
    chunks.push(b);
    byteLen += b.length;
  };
  const startObj = (id: number) => {
    offsets[id] = byteLen;
    pushStr(`${id} 0 obj\n`);
  };
  const endObj = () => pushStr("\nendobj\n");

  pushStr("%PDF-1.4\n%\xFF\xFF\xFF\xFF\n");

  // 1: Catalog
  startObj(1);
  pushStr("<< /Type /Catalog /Pages 2 0 R >>");
  endObj();

  // 2: Pages
  startObj(2);
  pushStr("<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  endObj();

  // 3: Page (A5 MediaBox)
  startObj(3);
  pushStr(
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`
  );
  endObj();

  // 4: Image XObject
  startObj(4);
  pushStr(
    `<< /Type /XObject /Subtype /Image /Width ${imgWidth} /Height ${imgHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
  );
  pushBytes(jpegBytes);
  pushStr("\nendstream");
  endObj();

  // 5: Content stream drawing image full-bleed onto A5 page
  const contentStream = `q\n${pageW} 0 0 ${pageH} 0 0 cm\n/Im0 Do\nQ\n`;
  startObj(5);
  pushStr(`<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream`);
  endObj();

  const xrefStart = byteLen;
  pushStr(`xref\n0 6\n0000000000 65535 f \n`);
  for (let i = 1; i <= 5; i++) {
    pushStr(`${String(offsets[i]).padStart(10, "0")} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`);

  const merged = new Uint8Array(byteLen);
  let pos = 0;
  for (const c of chunks) {
    merged.set(c, pos);
    pos += c.length;
  }
  return new Blob([merged], { type: "application/pdf" });
}

export async function downloadLuxuryQrPdfA5(
  shop: Shop,
  theme: LuxuryCardTheme,
  qrSourceCanvas: HTMLCanvasElement
): Promise<void> {
  const canvas = await renderLuxuryQrCardCanvas(shop, theme, qrSourceCanvas);
  const jpegBlob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), "image/jpeg", 0.96)
  );
  if (!jpegBlob) throw new Error("Failed to encode PDF image.");

  const jpegBytes = new Uint8Array(await jpegBlob.arrayBuffer());
  const pdfBlob = buildA5PdfFromJpeg(jpegBytes, canvas.width, canvas.height);
  triggerBlobDownload(pdfBlob, `${shop.slug}-qr-card-${theme}-A5.pdf`);
}
