"use client";

import React, { useEffect, useRef } from "react";
import { Shop } from "@/types/shop";
import { drawQrWithLogoOnCanvas } from "@/lib/qr-standee";

interface Props {
  shop: Pick<Shop, "logoUrl" | "logoLetter" | "brandColor" | "name">;
  url: string;
  size?: number;
  fgColor?: string;
  bgColor?: string;
  className?: string;
}

/**
 * Renders a level-H QR code with the shop's logo safely centered inside
 * a white-margined badge so it scans reliably in both screen previews and prints.
 */
export default function ShopQRCode({
  shop,
  url,
  size = 200,
  fgColor = "#141210",
  bgColor = "#FFFFFF",
  className = "",
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let active = true;
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Render at 2x resolution for Retina sharpness
    const scale = 2;
    canvas.width = size * scale;
    canvas.height = size * scale;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    drawQrWithLogoOnCanvas(ctx, {
      url,
      x: 0,
      y: 0,
      size: size * scale,
      shop,
      fgColor,
      bgColor,
    }).catch((err) => {
      if (active) console.error("QR render error:", err);
    });

    return () => {
      active = false;
    };
  }, [url, size, shop, fgColor, bgColor]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      className={`block ${className}`}
      aria-label={`QR code for ${shop.name}`}
    />
  );
}
