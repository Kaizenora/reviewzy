"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { Shop, ReviewTone } from "@/types/shop";
import { generateVariedReview } from "@/lib/synthesizer";
import { resolveGoogleReviewDestination } from "@/lib/google-links";
import {
  Check,
  RotateCcw,
  Copy,
  ExternalLink,
  Plus,
  Star,
  AlertCircle,
  CheckCircle2,
  FastForward,
} from "lucide-react";

interface Props {
  shop: Shop;
  isDemo?: boolean;
}

const RATING_LABELS: Record<number, string> = {
  1: "Poor",
  2: "Fair",
  3: "Good",
  4: "Very good",
  5: "Excellent",
};

export default function CustomerReviewFlow({ shop, isDemo = false }: Props) {
  // Enforce Shop Access ON/OFF cleanly
  if (shop.accessEnabled === false) {
    return (
      <div className="min-h-screen bg-[#F8F7F4] text-[#181715] flex items-center justify-center px-5 py-10">
        <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-stone-200 bg-stone-50 text-stone-600">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-stone-900">
            This service is currently unavailable
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-stone-600">
            Feedback collection for <span className="font-medium text-stone-900">{shop.name}</span> is
            temporarily paused. Please check back later or reach out to the store directly.
          </p>
        </div>
      </div>
    );
  }

  return <ActiveCustomerReviewFlow shop={shop} isDemo={isDemo} />;
}

function ActiveCustomerReviewFlow({ shop, isDemo = false }: Props) {
  const initialTags =
    shop.whatWentWellTags && shop.whatWentWellTags.length > 0
      ? [shop.whatWentWellTags[0], shop.whatWentWellTags[1]].filter(Boolean)
      : ["Courteous staff", "Clean store"];

  const [rating, setRating] = useState<number>(5);
  const [selectedTags, setSelectedTags] = useState<string[]>(initialTags);
  const [customTags, setCustomTags] = useState<string[]>([]);
  const [isAddingTag, setIsAddingTag] = useState(false);
  const [newTagInput, setNewTagInput] = useState("");
  const [activeTone, setActiveTone] = useState<ReviewTone>("standard");

  // Suggested review draft & typing animation state
  const [fullReviewText, setFullReviewText] = useState<string>("");
  const [typedLength, setTypedLength] = useState<number>(0);
  const [isTyping, setIsTyping] = useState<boolean>(false);
  const [isUserEdited, setIsUserEdited] = useState<boolean>(false);
  const [reduceMotion, setReduceMotion] = useState<boolean>(false);

  // Submission / thank-you state
  const [submitted, setSubmitted] = useState<boolean>(false);
  const [copiedNotice, setCopiedNotice] = useState<boolean>(false);
  const [popupBlockedUrl, setPopupBlockedUrl] = useState<string | null>(null);

  const rafRef = useRef<number | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const cancelAnimation = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
      const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      setReduceMotion(mq.matches);
      const handler = (e: MediaQueryListEvent) => setReduceMotion(e.matches);
      mq.addEventListener?.("change", handler);
      return () => mq.removeEventListener?.("change", handler);
    }
  }, []);

  const startTypingAnimation = useCallback(
    (text: string, shouldSkipMotion: boolean) => {
      cancelAnimation();

      if (shouldSkipMotion || text.length === 0) {
        setFullReviewText(text);
        setTypedLength(text.length);
        setIsTyping(false);
        return;
      }

      setFullReviewText(text);
      setTypedLength(0);
      setIsTyping(true);

      const startTime = performance.now();
      const msPerChar = 22; // Smooth ~45 chars/sec, lightweight on low-end phones

      const step = (now: number) => {
        const elapsed = now - startTime;
        const nextLen = Math.min(text.length, Math.floor(elapsed / msPerChar));
        setTypedLength(nextLen);

        if (nextLen >= text.length) {
          setIsTyping(false);
          rafRef.current = null;
        } else {
          rafRef.current = requestAnimationFrame(step);
        }
      };

      rafRef.current = requestAnimationFrame(step);
    },
    [cancelAnimation]
  );

  // Initial draft generation on mount
  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const initialDraft = generateVariedReview(
      shop.name,
      selectedTags,
      customTags,
      activeTone,
      5
    );
    setIsUserEdited(false);
    startTypingAnimation(initialDraft, prefersReduced);

    return () => cancelAnimation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shop.name]);

  const regenerateDraft = (
    tags: string[],
    customs: string[],
    tone: ReviewTone,
    starRating: number
  ) => {
    const draft = generateVariedReview(shop.name, tags, customs, tone, starRating);
    setIsUserEdited(false);
    setSubmitted(false);
    startTypingAnimation(draft, reduceMotion);
  };

  const handleRatingSelect = (stars: number) => {
    setRating(stars);
    if (!isUserEdited) {
      regenerateDraft(selectedTags, customTags, activeTone, stars);
    }
  };

  const toggleTag = (tag: string) => {
    const nextTags = selectedTags.includes(tag)
      ? selectedTags.filter((t) => t !== tag)
      : [...selectedTags, tag];
    setSelectedTags(nextTags);
    regenerateDraft(nextTags, customTags, activeTone, rating);
  };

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
      regenerateDraft(nextSelected, nextCustoms, activeTone, rating);
    }
  };

  const handleToneChange = (tone: ReviewTone) => {
    setActiveTone(tone);
    regenerateDraft(selectedTags, customTags, tone, rating);
  };

  const handleSkipAnimation = () => {
    cancelAnimation();
    setTypedLength(fullReviewText.length);
    setIsTyping(false);
  };

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    cancelAnimation();
    setIsTyping(false);
    setIsUserEdited(true);
    setFullReviewText(e.target.value);
    setTypedLength(e.target.value.length);
  };

  const handleCopyAndOpenGoogle = async () => {
    if (isTyping) return;
    const textToCopy = fullReviewText.trim();
    if (!textToCopy) return;

    // 1. Copy review text to clipboard
    let copySucceeded = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        await navigator.clipboard.writeText(textToCopy);
        copySucceeded = true;
      }
    } catch {
      copySucceeded = false;
    }

    if (!copySucceeded) {
      try {
        const temp = document.createElement("textarea");
        temp.value = textToCopy;
        temp.setAttribute("readonly", "");
        temp.style.position = "fixed";
        temp.style.opacity = "0";
        document.body.appendChild(temp);
        temp.select();
        document.execCommand("copy");
        document.body.removeChild(temp);
      } catch {
        // Ignore clipboard fallback error
      }
    }

    setCopiedNotice(true);
    setSubmitted(true);

    if (!isDemo) {
      // Log submission asynchronously without delaying popup/navigation
      fetch("/api/reviews/log", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shopSlug: shop.slug,
          rating,
          tags: selectedTags,
          reviewText: textToCopy,
          tone: activeTone,
          actionStatus: "copied_and_opened_google",
        }),
      }).catch(() => {
        // Non-blocking analytics
      });

      const targetUrl = resolveGoogleReviewDestination(shop);
      if (targetUrl) {
        const opened = window.open(targetUrl, "_blank", "noopener,noreferrer");
        if (!opened) {
          // Mobile / strict popup blocker fallback: show direct clickable button in Thank-You state
          setPopupBlockedUrl(targetUrl);
        } else {
          setPopupBlockedUrl(null);
        }
      }
    }
  };

  const allPositiveTags = Array.from(
    new Set([...(shop.whatWentWellTags || []), ...customTags])
  );

  const resolvedDestination = resolveGoogleReviewDestination(shop);

  if (submitted) {
    return (
      <div className="min-h-screen bg-[#F8F7F4] text-[#181715] flex flex-col justify-between max-w-md mx-auto px-5 py-8">
        <div className="my-auto rounded-2xl border border-stone-200 bg-white p-7 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#B85422]/10 text-[#B85422]">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-semibold text-stone-900">
            Thank you for reviewing {shop.name}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-stone-600">
            {isDemo
              ? "Your review draft has been copied to your clipboard (preview mode)."
              : "Your review has been copied to your clipboard. Paste it into the Google review box and tap Post."}
          </p>

          <div className="mt-5 rounded-xl border border-stone-200 bg-stone-50 p-4 text-left text-xs leading-relaxed text-stone-700">
            {fullReviewText}
          </div>

          {!isDemo && resolvedDestination && (
            <a
              href={popupBlockedUrl || resolvedDestination}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#B85422] px-5 py-3.5 text-sm font-semibold text-white hover:bg-[#9E461B] transition-colors"
            >
              <span>Open Google review box</span>
              <ExternalLink className="h-4 w-4" />
            </a>
          )}

          <button
            type="button"
            onClick={() => {
              setSubmitted(false);
              setCopiedNotice(false);
            }}
            className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-xs font-medium text-stone-600 hover:text-stone-900"
          >
            Back to edit review draft
          </button>
        </div>

        <footer className="pt-6 text-center text-xs text-stone-500">
          Reviewzy
        </footer>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F7F4] text-[#181715] flex flex-col max-w-md mx-auto">
      <main className="flex-1 px-5 pt-6 pb-28">
        {/* Preview Mode Banner */}
        {isDemo && (
          <div className="mb-5 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-center text-xs text-stone-600">
            <span className="font-semibold text-[#B85422] mr-1.5">Preview Mode</span>
            Live shop QR codes open Google&apos;s write-a-review screen.
          </div>
        )}

        {/* Header: Shop Logo + Name + Location */}
        <header className="flex flex-col items-center text-center pb-6 border-b border-stone-200">
          {shop.logoUrl ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={shop.logoUrl}
              alt={shop.name}
              className="h-16 w-16 rounded-2xl object-cover border border-stone-200 bg-white shadow-sm mb-3"
            />
          ) : (
            <div
              className="h-16 w-16 rounded-2xl flex items-center justify-center text-white font-semibold text-2xl shadow-sm mb-3"
              style={{ backgroundColor: shop.brandColor || "#B85422" }}
            >
              {shop.logoLetter || shop.name.charAt(0).toUpperCase()}
            </div>
          )}

          <h1 className="text-2xl font-semibold tracking-tight text-stone-900">
            {shop.name}
          </h1>
          {shop.location && (
            <p className="mt-1 text-xs text-stone-500">{shop.location}</p>
          )}

          {/* Interactive Large Star Tap Targets (No Review Gating — identical flow for all ratings) */}
          <div className="mt-5">
            <div
              className="flex items-center justify-center gap-2"
              role="radiogroup"
              aria-label="Select your rating"
            >
              {[1, 2, 3, 4, 5].map((star) => {
                const active = star <= rating;
                return (
                  <button
                    key={star}
                    type="button"
                    role="radio"
                    aria-checked={rating === star}
                    aria-label={`${star} star${star > 1 ? "s" : ""}`}
                    onClick={() => handleRatingSelect(star)}
                    className="flex h-12 w-12 items-center justify-center rounded-xl border border-stone-200 bg-white transition-colors hover:border-[#B85422]/60 focus:outline-none focus:ring-2 focus:ring-[#B85422]/30"
                  >
                    <Star
                      className={`h-7 w-7 transition-colors ${
                        active
                          ? "fill-[#B85422] text-[#B85422]"
                          : "text-stone-300"
                      }`}
                    />
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-xs font-medium text-stone-600">
              Your rating: <span className="text-stone-900">{RATING_LABELS[rating]}</span>
            </p>
          </div>
        </header>

        {/* Highlights Section */}
        <section className="mt-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-stone-600">
              Select highlights
            </h2>
            <span className="text-xs text-stone-500">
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
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-sm font-medium transition-colors ${
                    isSelected
                      ? "border-[#B85422] bg-[#B85422] text-white"
                      : "border-stone-200 bg-white text-stone-700 hover:border-stone-400"
                  }`}
                >
                  {isSelected && <Check className="h-3.5 w-3.5" />}
                  <span>{tag}</span>
                </button>
              );
            })}

            {!isAddingTag ? (
              <button
                type="button"
                onClick={() => setIsAddingTag(true)}
                className="inline-flex items-center gap-1 rounded-lg border border-dashed border-stone-300 bg-white px-3.5 py-2 text-sm font-medium text-stone-600 hover:border-stone-500 hover:text-stone-900 transition-colors"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add note</span>
              </button>
            ) : (
              <form onSubmit={handleAddCustomTag} className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={newTagInput}
                  onChange={(e) => setNewTagInput(e.target.value)}
                  placeholder="Enter highlight"
                  autoFocus
                  className="w-36 rounded-lg border border-[#B85422] bg-white px-3 py-1.5 text-sm text-stone-900 outline-none"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-[#B85422] px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Add
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsAddingTag(false);
                    setNewTagInput("");
                  }}
                  className="px-2 py-1.5 text-xs text-stone-500 hover:text-stone-900"
                >
                  Cancel
                </button>
              </form>
            )}
          </div>
        </section>

        {/* Suggested Review Draft Card */}
        <section className="mt-6 rounded-2xl border border-stone-200 bg-white shadow-sm overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 px-4 py-3 bg-stone-50/70">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-stone-800">
                Suggested review
              </span>
              <button
                type="button"
                onClick={() =>
                  regenerateDraft(selectedTags, customTags, activeTone, rating)
                }
                className="inline-flex items-center gap-1 rounded-md border border-stone-200 bg-white px-2.5 py-1 text-xs font-medium text-stone-700 hover:border-stone-400 transition-colors"
              >
                <RotateCcw className="h-3 w-3 text-[#B85422]" />
                <span>New draft</span>
              </button>
              {isTyping && (
                <button
                  type="button"
                  onClick={handleSkipAnimation}
                  className="inline-flex items-center gap-1 rounded-md border border-stone-200 bg-white px-2 py-1 text-xs font-medium text-[#B85422] hover:bg-stone-100 transition-colors"
                >
                  <FastForward className="h-3 w-3" />
                  <span>Skip</span>
                </button>
              )}
            </div>

            <div className="inline-flex rounded-lg border border-stone-200 bg-white p-0.5 text-xs font-medium">
              {(
                [
                  { id: "standard", label: "Standard" },
                  { id: "shorter", label: "Short" },
                  { id: "hinglish", label: "Hinglish" },
                ] as { id: ReviewTone; label: string }[]
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleToneChange(t.id)}
                  className={`rounded-md px-2.5 py-1 transition-colors ${
                    activeTone === t.id
                      ? "bg-[#181715] text-white"
                      : "text-stone-600 hover:text-stone-900"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="p-4">
            {isTyping ? (
              <div
                onClick={() => {
                  handleSkipAnimation();
                  setTimeout(() => textareaRef.current?.focus(), 0);
                }}
                role="status"
                aria-live="polite"
                className="min-h-[120px] cursor-text text-[15px] leading-relaxed text-stone-800 whitespace-pre-wrap"
              >
                {fullReviewText.slice(0, typedLength)}
                <span
                  aria-hidden="true"
                  className="inline-block w-0.5 h-4 bg-[#B85422] ml-0.5 align-middle typing-cursor"
                />
              </div>
            ) : (
              <textarea
                ref={textareaRef}
                value={fullReviewText}
                onChange={handleTextareaChange}
                rows={5}
                aria-label="Review draft"
                placeholder="Write or refine your review here..."
                className="block w-full resize-none bg-transparent text-[15px] leading-relaxed text-stone-900 placeholder:text-stone-400 outline-none"
              />
            )}

            <div className="mt-2 flex items-center justify-between border-t border-stone-100 pt-2.5 text-xs text-stone-500">
              <span>
                {isTyping
                  ? "Drafting review text..."
                  : "You can edit any word above before posting."}
              </span>
              {isUserEdited && (
                <span className="font-medium text-[#B85422]">Edited</span>
              )}
            </div>
          </div>
        </section>

        {copiedNotice && (
          <div className="mt-4 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-center text-xs font-medium text-stone-700">
            Review text copied to clipboard.
          </div>
        )}

        <footer className="mt-8 text-center text-xs text-stone-400">
          Reviewzy
        </footer>
      </main>

      {/* Single Sticky Action Bar */}
      <div className="sticky bottom-0 z-20 border-t border-stone-200 bg-[#F8F7F4]/95 backdrop-blur-sm px-5 py-3.5">
        <button
          type="button"
          onClick={handleCopyAndOpenGoogle}
          disabled={isTyping || !fullReviewText.trim()}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#B85422] px-5 py-3.5 text-base font-semibold text-white shadow-sm hover:bg-[#9E461B] transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
        >
          <Copy className="h-4 w-4" />
          <span>
            {isTyping
              ? "Preparing draft..."
              : isDemo
              ? "Copy review (Preview)"
              : "Copy & open Google"}
          </span>
          {!isDemo && !isTyping && <ExternalLink className="h-4 w-4 opacity-80" />}
        </button>
      </div>
    </div>
  );
}
