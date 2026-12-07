"use client";

import React, { useEffect, useState } from "react";
import { Star } from "lucide-react";

type ShopLike = {
  name: string;
  logoUrl?: string;
  logoLetter?: string;
  brandColor?: string;
};

const MARK_SIZES = {
  sm: "h-10 w-10 rounded-xl text-base",
  md: "h-14 w-14 rounded-2xl text-xl",
  lg: "h-20 w-20 rounded-[22px] text-3xl",
} as const;

/** Shop logo, or its brand-colour letter badge. */
export function ShopMark({
  shop,
  size = "md",
  className = "",
}: {
  shop: ShopLike;
  size?: keyof typeof MARK_SIZES;
  className?: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [shop.logoUrl]);

  const base = `${MARK_SIZES[size]} flex-shrink-0 ${className}`;
  const cleanLogo = shop.logoUrl?.trim();

  if (cleanLogo && !imgFailed) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={cleanLogo}
        alt={shop.name}
        onError={() => setImgFailed(true)}
        className={`${base} border border-line bg-white object-cover`}
      />
    );
  }
  return (
    <div
      className={`${base} flex items-center justify-center font-display font-semibold text-white`}
      style={{ backgroundColor: shop.brandColor || "#D4A853" }}
      aria-hidden="true"
    >
      {shop.logoLetter || shop.name.charAt(0).toUpperCase()}
    </div>
  );
}

/** Row of stars. `value` fills that many; omit for all five. */
export function Stars({
  value = 5,
  className = "h-4 w-4",
  emptyClassName = "text-line-strong",
}: {
  value?: number;
  className?: string;
  emptyClassName?: string;
}) {
  return (
    <div className="flex items-center gap-0.5" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((s) => (
        <Star
          key={s}
          className={`${className} ${
            s <= value ? "fill-gold text-gold" : emptyClassName
          }`}
          strokeWidth={1.5}
        />
      ))}
    </div>
  );
}

/** Official four-colour Google "G". */
export function GoogleG({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

/** "Designed by SG" credit. */
export function DesignedBySG({
  tone = "light",
  className = "",
}: {
  tone?: "light" | "dark";
  className?: string;
}) {
  const dark = tone === "dark";
  return (
    <div
      className={`inline-flex items-center gap-2 text-xs ${
        dark ? "text-white/60" : "text-ink-500"
      } ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/sg-logo.png" alt="SG logo" className="h-4 w-auto object-contain" />
      <span>
        Designed by{" "}
        <span className={`font-semibold ${dark ? "text-gold" : "text-gold-700"}`}>
          SG
        </span>
      </span>
    </div>
  );
}

/** Reviewzy wordmark. */
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-display text-[17px] font-semibold tracking-tight text-ink ${className}`}>
      <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-gold">
        <Star className="h-3.5 w-3.5 fill-ink text-ink" strokeWidth={1.5} />
      </span>
      Reviewzy
    </span>
  );
}
