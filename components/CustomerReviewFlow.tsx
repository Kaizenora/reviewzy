"use client";

import React, { useState, useEffect, useRef } from "react";
import { Shop, ReviewTone } from "@/types/shop";
import { logReviewGenerated } from "@/lib/supabase";
import { generateVariedReview } from "@/lib/synthesizer";
import confetti from "canvas-confetti";
import { ShopMark, Stars, GoogleG, DesignedBySG } from "@/components/ui";
import {
  Check,
  RotateCcw,
  Copy,
  ExternalLink,
  Plus,
  Pencil,
  X,
} from "lucide-react";

interface Props {
  shop: Shop;
  isDemo?: boolean;
}

export default function CustomerReviewFlow({ shop, isDemo = false }: Props) {
  // Pre-select first 2 tags or fallback tags
  const initialTags =
    shop.whatWentWellTags && shop.whatWentWellTags.length > 0
      ? [shop.whatWentWellTags[0], shop.whatWentWellTags[1]].filter(Boolean)
      : ["Tasty food", "Friendly staff"];

  const [selectedTags, setSelectedTags] = useState<string[]>(initialTags);
  const [customTags, setCustomTags] = useState<string[]>([]);
  const [isAddingTag, setIsAddingTag] = useState(false);
  const [newTagInput, setNewTagInput] = useState("");

  // Tone state: natural (standard), short (shorter), hinglish (hinglish)
  const [activeTone, setActiveTone] = useState<ReviewTone>("standard");

  // Review draft state (full target text vs displayed animated text)
  const [fullReviewText, setFullReviewText] = useState<string>("");
  const [displayedReviewText, setDisplayedReviewText] = useState<string>("");
  const [isTyping, setIsTyping] = useState(false);
  const [isUserEdited, setIsUserEdited] = useState(false);

  // Typing animation interval ref
  const typingTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Copy success & toast state
  const [copied, setCopied] = useState(false);

  // Smooth typewriter runner
  const startTypewriter = (text: string) => {
    if (typingTimerRef.current) {
      clearInterval(typingTimerRef.current);
    }

    setIsTyping(true);
    setDisplayedReviewText("");

    let index = 0;
    const len = text.length;

    // Smooth, realistic typewriter animation (1 char at a time at ~28ms)
    typingTimerRef.current = setInterval(() => {
      index += 1;
      if (index >= len) {
        setDisplayedReviewText(text);
        setIsTyping(false);
        if (typingTimerRef.current) clearInterval(typingTimerRef.current);
      } else {
        setDisplayedReviewText(text.slice(0, index));
      }
    }, 28);
  };

  // Generate initial review on mount or when shop changes
  useEffect(() => {
    const text = generateVariedReview(
      shop.name,
      selectedTags,
      customTags,
      activeTone
    );
    setFullReviewText(text);
    setIsUserEdited(false);
    startTypewriter(text);

    return () => {
      if (typingTimerRef.current) clearInterval(typingTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shop.name]);

  // Regenerate draft review with typewriter effect
  const triggerReviewUpdate = (
    tags: string[],
    customs: string[],
    tone: ReviewTone
  ) => {
    const text = generateVariedReview(shop.name, tags, customs, tone);
    setFullReviewText(text);
    setIsUserEdited(false);
    startTypewriter(text);
  };

  // Toggle selection of tags
  const toggleTag = (tag: string) => {
    const nextTags = selectedTags.includes(tag)
      ? selectedTags.filter((t) => t !== tag)
      : [...selectedTags, tag];

    setSelectedTags(nextTags);
    triggerReviewUpdate(nextTags, customTags, activeTone);
  };

  // Add custom tag
  const handleAddCustomTag = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTagInput.trim();
    if (trimmed && !customTags.includes(trimmed)) {
      const nextCustoms = [...customTags, trimmed];
      const nextSelected = [...selectedTags, trimmed];
      setCustomTags(nextCustoms);
      setSelectedTags(nextSelected);
      setNewTagInput("");
      setIsAddingTag(false);
      triggerReviewUpdate(nextSelected, nextCustoms, activeTone);
    }
  };

  // Switch tone
  const handleToneChange = (tone: ReviewTone) => {
    setActiveTone(tone);
    triggerReviewUpdate(selectedTags, customTags, tone);
  };

  // Re-draft button to roll another variation from the extensive library
  const handleReDraft = () => {
    triggerReviewUpdate(selectedTags, customTags, activeTone);
  };

  // Handle manual typing/editing in the textarea
  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    // If typing animation was running, stop it and immediately take user's text
    if (typingTimerRef.current) {
      clearInterval(typingTimerRef.current);
    }
    setIsTyping(false);
    setIsUserEdited(true);
    setFullReviewText(e.target.value);
    setDisplayedReviewText(e.target.value);
  };

  // If user clicks into textarea while typing, immediately show full text
  const handleTextareaFocus = () => {
    if (isTyping) {
      if (typingTimerRef.current) clearInterval(typingTimerRef.current);
      setIsTyping(false);
      setDisplayedReviewText(fullReviewText);
    }
  };

  // Copy to clipboard and launch Google Maps
  const handleCopyAndOpenGoogle = async () => {
    const textToCopy = (isTyping ? fullReviewText : displayedReviewText).trim();
    if (!textToCopy) return;

    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = textToCopy;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
    }

    // Trigger celebration confetti
    try {
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.8 },
        colors: ["#D4A853", "#E4C687", "#17171A", "#F5EBD2"],
      });
    } catch {
      // Confetti fallback
    }

    // In demo mode — don't redirect, just show copied toast
    if (!isDemo) {
      // Log review activity
      logReviewGenerated({
        shopSlug: shop.slug,
        rating: 5,
        tags: selectedTags,
        reviewText: textToCopy,
        tone: activeTone,
        actionStatus: "copied_and_opened_google",
      });

      // Deep-link directly to Google's official Write-a-Review dialog
      let targetUrl = shop.googleReviewUrl?.trim();
      if (
        !targetUrl ||
        (!targetUrl.includes("search.google.com/local/writereview") &&
         !targetUrl.includes("g.page/r/"))
      ) {
        // If raw Place ID or a link containing Place ID is provided
        const placeIdMatch = targetUrl?.match(/(?:placeid=|place_id=|!1s|^)(ChIJ[a-zA-Z0-9_-]{20,})/);
        if (placeIdMatch && placeIdMatch[1]) {
          targetUrl = `https://search.google.com/local/writereview?placeid=${placeIdMatch[1]}`;
        } else if (shop.slug === "png-jewellers") {
          targetUrl = "https://search.google.com/local/writereview?placeid=ChIJ9fffw3yw3DsR1p_SKLjr9tM";
        } else if (!targetUrl) {
          targetUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
            `${shop.name} ${shop.location}`
          )}`;
        }
      }

      setTimeout(() => {
        window.open(targetUrl, "_blank", "noopener,noreferrer");
      }, 700);
    }

    setTimeout(() => {
      setCopied(false);
    }, 4000);
  };

  // Combine default tags with custom tags
  const allPositiveTags = Array.from(
    new Set([...shop.whatWentWellTags, ...customTags])
  );

  return (
    <div className="min-h-[100dvh] bg-white md:bg-paper-100 md:py-6">
      <div className="mx-auto flex min-h-[100dvh] w-full max-w-md flex-col bg-white px-5 pb-6 pt-6 md:min-h-0 md:rounded-[28px] md:border md:border-line md:px-8 md:pb-8 md:pt-8 md:shadow-lift">
        {/* DEMO BANNER */}
        {isDemo && (
          <div className="mb-6 flex animate-fade items-center gap-2.5 rounded-xl border border-gold-100 bg-gold-50 px-3.5 py-2.5">
            <span className="pill border-gold-300 bg-white text-gold-700">Demo</span>
            <span className="text-xs leading-snug text-ink-600">
              This is a preview — real businesses open Google Maps on tap
            </span>
          </div>
        )}

        {/* HEADER: SHOP + STARS */}
        <header className="flex animate-rise flex-col items-center pb-8 pt-2 text-center">
          {shop.slug.toLowerCase() === "chandukaka-jewels" && (
            <ShopMark shop={shop} size="md" className="mb-4" />
          )}
          <h1 className="mb-2 font-display text-[26px] font-semibold leading-tight tracking-[-0.02em] text-ink">
            {shop.name}
          </h1>
          <Stars className="h-5 w-5" />
          <p className="mt-3 text-[15px] text-ink-500">
            Tap highlights to craft your review
          </p>
        </header>

        {/* WHAT WENT WELL? */}
        <section className="mb-8 animate-rise [animation-delay:60ms]">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="font-display text-base font-semibold text-ink">
              What went well?
            </h2>
            <span className="tabular text-xs text-ink-500">
              {selectedTags.length} selected
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {allPositiveTags.map((tag) => {
              const isSelected = selectedTags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => toggleTag(tag)}
                  className={`chip ${isSelected ? "chip-active" : ""}`}
                >
                  {isSelected && (
                    <Check className="h-3.5 w-3.5 text-ink" strokeWidth={2.5} />
                  )}
                  <span>{tag}</span>
                </button>
              );
            })}

            {/* ADD CUSTOM TAG */}
            {!isAddingTag ? (
              <button
                type="button"
                onClick={() => setIsAddingTag(true)}
                className="chip border-dashed text-ink-500 hover:text-ink"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add my own</span>
              </button>
            ) : (
              <form
                onSubmit={handleAddCustomTag}
                className="flex w-full animate-fade items-center gap-2 sm:w-auto"
              >
                <input
                  type="text"
                  value={newTagInput}
                  onChange={(e) => setNewTagInput(e.target.value)}
                  placeholder="e.g. Super clean"
                  autoFocus
                  className="input h-10 flex-1 rounded-full sm:w-44 sm:flex-none"
                />
                <button type="submit" className="btn btn-primary h-10 rounded-full px-4 text-sm">
                  Add
                </button>
                <button
                  type="button"
                  aria-label="Cancel"
                  onClick={() => {
                    setIsAddingTag(false);
                    setNewTagInput("");
                  }}
                  className="icon-btn h-10 w-10 rounded-full"
                >
                  <X className="h-4 w-4" />
                </button>
              </form>
            )}
          </div>
        </section>

        {/* REVIEW EDITOR */}
        <section className="card mb-6 animate-rise p-4 md:bg-paper-50 md:shadow-none transition-colors duration-200 [animation-delay:120ms] focus-within:border-gold-300">
          <div className="mb-3 flex items-center justify-between gap-3">
            <span className="flex items-center gap-1.5 text-sm font-medium text-ink">
              <Pencil className="h-3.5 w-3.5 text-gold-700" />
              Edit review
            </span>
            <button
              type="button"
              onClick={handleReDraft}
              title="Change review wording"
              className="btn btn-ghost h-8 rounded-lg px-2.5 text-[13px]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Change</span>
            </button>
          </div>

          {/* TONE SWITCHER */}
          <div className="segmented mb-4 flex w-full" role="group" aria-label="Review tone">
            {(
              [
                ["standard", "Natural"],
                ["shorter", "Short"],
                ["hinglish", "Hinglish"],
              ] as [ReviewTone, string][]
            ).map(([tone, label]) => (
              <button
                key={tone}
                type="button"
                aria-pressed={activeTone === tone}
                onClick={() => handleToneChange(tone)}
                className={`segment flex-1 ${activeTone === tone ? "segment-active" : ""}`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* EDITABLE TEXTAREA WITH TYPEWRITER */}
          <div className="relative">
            <textarea
              value={displayedReviewText}
              onChange={handleTextareaChange}
              onFocus={handleTextareaFocus}
              rows={5}
              aria-label="Your review"
              placeholder="Tap highlights above or write your review directly here..."
              className="w-full resize-none bg-transparent text-base leading-relaxed text-ink outline-none placeholder:text-ink-400"
            />
          </div>

          <div className="mt-2 flex items-center justify-between gap-3 border-t border-line pt-3">
            <span className="flex items-center gap-2 text-xs text-ink-500">
              {isTyping && (
                <span className="h-1.5 w-1.5 flex-shrink-0 animate-pulse rounded-full bg-gold" aria-hidden="true" />
              )}
              Tap anywhere above to edit or add details
            </span>
            {isUserEdited && (
              <span className="pill pill-gold animate-fade">Customized</span>
            )}
          </div>
        </section>

        {/* COPY TOAST */}
        {copied && (
          <div className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-4">
            <div
              role="status"
              className="flex animate-rise items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-[13px] font-medium text-white shadow-pop"
            >
              <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-gold">
                <Check className="h-3 w-3 text-ink" strokeWidth={3} />
              </span>
              <span>
                {isDemo
                  ? "Review copied (demo preview)"
                  : "Review copied — opening Google"}
              </span>
            </div>
          </div>
        )}

        {/* PRIMARY ACTION: sticky on phones so it is always in reach */}
        <div className="sticky bottom-0 z-10 -mx-5 mt-auto border-t border-line bg-white px-5 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 md:-mx-8 md:px-8 md:pb-5">
          <button
            type="button"
            onClick={handleCopyAndOpenGoogle}
            disabled={!displayedReviewText.trim()}
            className="btn btn-primary btn-lg w-full"
          >
            {isDemo ? <Copy className="h-5 w-5" /> : <GoogleG className="h-5 w-5" />}
            <span>{isDemo ? "Copy review (Demo)" : "Copy review & open Google"}</span>
            {!isDemo && <ExternalLink className="h-4 w-4 opacity-60" />}
          </button>
        </div>

        <div className="flex justify-center pt-4 md:pt-5">
          <DesignedBySG />
        </div>
      </div>
    </div>
  );
}
