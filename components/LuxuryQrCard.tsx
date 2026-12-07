"use client";

import React from "react";
import { QRCodeSVG } from "qrcode.react";
import { Shop } from "@/types/shop";
import { GoogleG } from "@/components/ui";
import { LuxuryCardTheme } from "@/lib/qr-preferences";

interface LuxuryQrCardProps {
  shop: Shop;
  theme: LuxuryCardTheme;
  qrValue: string;
  className?: string;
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

function CornerOrnament({
  gold,
  transform,
}: {
  gold: string;
  transform?: string;
}) {
  // Drawn in top-left corner of 740x1050 coordinate space, then mirrored via SVG transform
  const topDiamonds = [62, 74, 86, 98, 110];
  const sideDiamonds = [72, 84, 96, 108];

  return (
    <g transform={transform} stroke={gold} fill="none" strokeWidth="1.05">
      {/* L-bracket */}
      <polyline points="50,152 50,50 152,50" />
      <polyline points="56,118 56,56 118,56" strokeOpacity="0.65" />

      {/* Top lattice diamonds */}
      {topDiamonds.map((cx) => (
        <polygon
          key={`td-${cx}`}
          points={`${cx},55 ${cx + 5},60 ${cx},65 ${cx - 5},60`}
          strokeWidth="0.95"
        />
      ))}

      {/* Side lattice diamonds */}
      {sideDiamonds.map((cy) => (
        <polygon
          key={`sd-${cy}`}
          points={`60,${cy - 5} 65,${cy} 60,${cy + 5} 55,${cy}`}
          strokeWidth="0.95"
        />
      ))}

      {/* Sunburst lines fanning inward */}
      <line x1="58" y1="58" x2="128" y2="78" strokeWidth="0.75" strokeOpacity="0.7" />
      <line x1="58" y1="58" x2="118" y2="96" strokeWidth="0.75" strokeOpacity="0.7" />
      <line x1="58" y1="58" x2="104" y2="112" strokeWidth="0.75" strokeOpacity="0.7" />
      <line x1="58" y1="58" x2="84" y2="124" strokeWidth="0.75" strokeOpacity="0.7" />
    </g>
  );
}

function SideDiamondColumn({ x, color }: { x: number; color: string }) {
  const ys = [245, 315, 385, 455, 525, 595, 665, 735, 805];
  return (
    <g stroke={color} fill="none" strokeWidth="1">
      {ys.map((y) => (
        <g key={`col-${x}-${y}`}>
          <polygon points={`${x},${y - 22} ${x + 18},${y} ${x},${y + 22} ${x - 18},${y}`} />
          <circle cx={x} cy={y} r="1.4" fill={color} stroke="none" />
        </g>
      ))}
    </g>
  );
}

export function LuxuryQrCard({
  shop,
  theme,
  qrValue,
  className = "",
}: LuxuryQrCardProps) {
  const p = PALETTES[theme];
  const nameLen = shop.name.trim().length;
  const nameFontSize =
    nameLen > 34 ? "4.6cqw" : nameLen > 24 ? "5.4cqw" : nameLen > 17 ? "6.2cqw" : "7.0cqw";

  const locLen = (shop.location || "").trim().length;
  const addressFontSize = locLen > 54 ? "2.4cqw" : locLen > 38 ? "2.65cqw" : "2.9cqw";

  return (
    <div
      className={`relative aspect-[148/210] w-full select-none overflow-hidden shadow-lift [container-type:inline-size] ${className}`}
      style={{ backgroundColor: p.bg }}
    >
      {/* VECTOR BORDER, CORNER ORNAMENTS, SIDE DIAMONDS & DIVIDERS */}
      <svg
        viewBox="0 0 740 1050"
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        {/* Outer double gold frame */}
        <rect
          x="22"
          y="22"
          width="696"
          height="1006"
          fill="none"
          stroke={p.gold}
          strokeWidth="1.6"
        />
        <rect
          x="34"
          y="34"
          width="672"
          height="982"
          fill="none"
          stroke={p.gold}
          strokeWidth="1"
          strokeOpacity="0.85"
        />

        {/* 4 Symmetrical Art-Deco Corner Ornaments */}
        <CornerOrnament gold={p.gold} />
        <CornerOrnament gold={p.gold} transform="translate(740,0) scale(-1,1)" />
        <CornerOrnament gold={p.gold} transform="translate(0,1050) scale(1,-1)" />
        <CornerOrnament gold={p.gold} transform="translate(740,1050) scale(-1,-1)" />

        {/* Subtle vertical diamond columns left & right */}
        <SideDiamondColumn x={95} color={p.sideDiamond} />
        <SideDiamondColumn x={645} color={p.sideDiamond} />

        {/* Prominent elongated vertical diamonds beside QR frame */}
        <polygon
          points="154,580 163,618 154,656 145,618"
          fill="none"
          stroke={p.gold}
          strokeWidth="1.2"
          strokeOpacity="0.8"
        />
        <polygon
          points="586,580 595,618 586,656 577,618"
          fill="none"
          stroke={p.gold}
          strokeWidth="1.2"
          strokeOpacity="0.8"
        />

        {/* Top Diamond Divider (below address) */}
        <line x1="238" y1="268" x2="361" y2="268" stroke={p.gold} strokeWidth="1" strokeOpacity="0.75" />
        <polygon
          points="370,261 377,268 370,275 363,268"
          fill="none"
          stroke={p.gold}
          strokeWidth="1.15"
        />
        <line x1="379" y1="268" x2="502" y2="268" stroke={p.gold} strokeWidth="1" strokeOpacity="0.75" />

        {/* Bottom Diamond Divider (below QR box) */}
        <line x1="238" y1="846" x2="361" y2="846" stroke={p.gold} strokeWidth="1" strokeOpacity="0.75" />
        <polygon
          points="370,839 377,846 370,853 363,846"
          fill="none"
          stroke={p.gold}
          strokeWidth="1.15"
        />
        <line x1="379" y1="846" x2="502" y2="846" stroke={p.gold} strokeWidth="1" strokeOpacity="0.75" />
      </svg>

      {/* CARD CONTENT OVERLAY (exact vertical coordinates aligned to 740x1050 template) */}
      <div className="relative z-10 flex h-full w-full flex-col items-center px-[13%] text-center">
        {/* 1. SHOP NAME & SHORT ADDRESS (no logo medallion) */}
        <div
          className="flex w-full max-w-[84%] flex-col items-center justify-center"
          style={{ height: "16.5%", marginTop: "7.8%" }}
        >
          <h2
            className="line-clamp-2 w-full font-serif font-semibold leading-[1.12] tracking-[-0.01em]"
            style={{ fontSize: nameFontSize, color: p.title }}
          >
            {shop.name}
          </h2>
          {shop.location && (
            <p
              className="mt-[1.3cqw] line-clamp-2 w-full font-sans font-normal leading-[1.28]"
              style={{ fontSize: addressFontSize, color: p.address }}
            >
              {shop.location}
            </p>
          )}
        </div>

        {/* Space reserved for Top Diamond Divider (at y=268 / 1050 = 25.5%) */}
        <div style={{ height: "3.2%" }} />

        {/* 3. SCAN & REVIEW US + GOOGLE G ROW */}
        <div className="flex flex-col items-center">
          <p
            className="font-serif italic leading-[1.08]"
            style={{ fontSize: "4.6cqw", color: p.italic }}
          >
            Scan &amp;
          </p>
          <p
            className="font-serif font-semibold leading-[1.05] tracking-[-0.01em]"
            style={{ fontSize: "7.2cqw", color: p.title }}
          >
            Review Us
          </p>

          <div
            className="flex items-center justify-center gap-[1.8cqw]"
            style={{ marginTop: "2.2cqw" }}
          >
            <span
              className="flex items-center justify-center rounded-full bg-white"
              style={{ width: "3.8cqw", height: "3.8cqw", padding: "0.55cqw" }}
            >
              <GoogleG className="h-full w-full" />
            </span>
            <span
              className="font-serif font-normal tracking-[0.01em]"
              style={{ fontSize: "2.75cqw", color: p.googleText }}
            >
              Review us on Google
            </span>
          </div>
        </div>

        {/* 4. QR CODE IN FRAMED BOX (always pure black on crisp white) */}
        <div
          className="flex items-center justify-center"
          style={{
            marginTop: "3.8cqw",
            width: "46.5cqw",
            height: "46.5cqw",
            border: `1.5px solid ${p.gold}`,
            padding: "1.4cqw",
          }}
        >
          <div className="flex h-full w-full items-center justify-center bg-white p-[7%]">
            <QRCodeSVG
              value={qrValue}
              size={256}
              level="H"
              bgColor="#FFFFFF"
              fgColor="#000000"
              includeMargin={false}
              className="h-full w-full"
            />
          </div>
        </div>

        {/* Space reserved for Bottom Diamond Divider (at y=846 / 1050 = 80.6%) */}
        <div className="mt-auto flex flex-col items-center" style={{ paddingBottom: "8.2%" }}>
          <p
            className="whitespace-nowrap font-serif italic leading-tight"
            style={{ fontSize: "2.7cqw", color: p.italic }}
          >
            Review smartly in less than 10 seconds
          </p>
          <p
            className="mt-[1.3cqw] font-sans font-medium tracking-[0.06em]"
            style={{ fontSize: "2.05cqw", color: p.powered }}
          >
            powered by Reviewzy
          </p>
        </div>
      </div>
    </div>
  );
}
