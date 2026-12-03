"use client";

import React, { useState, useEffect } from "react";
import { AlertTriangle, X } from "lucide-react";

interface Props {
  open: boolean;
  shopName: string;
  targetEnabled: boolean; // true = turning ON, false = turning OFF
  busy?: boolean;
  error?: string | null;
  onCancel: () => void;
  onConfirm: (confirmationText: string) => void;
}

export default function AdminAccessModal({
  open,
  shopName,
  targetEnabled,
  busy = false,
  error = null,
  onCancel,
  onConfirm,
}: Props) {
  const [confirmInput, setConfirmInput] = useState("");

  useEffect(() => {
    if (open) {
      setConfirmInput("");
    }
  }, [open, shopName, targetEnabled]);

  if (!open) return null;

  const isConfirmed = confirmInput.trim().toLowerCase() === "yes";
  const actionLabel = targetEnabled ? "Turn Access ON" : "Turn Access OFF";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="access-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#B85422]/10 text-[#B85422]">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="access-modal-title"
                className="text-base font-semibold text-stone-900"
              >
                {actionLabel}: {shopName}
              </h2>
              <p className="text-xs text-stone-500">Confirmation required</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            aria-label="Close confirmation dialog"
            className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-stone-600">
          {targetEnabled ? (
            <>
              Enabling access restores the customer QR review page for{" "}
              <strong className="text-stone-900">{shopName}</strong> immediately.
            </>
          ) : (
            <>
              Disabling access pauses the customer QR review page for{" "}
              <strong className="text-stone-900">{shopName}</strong>. Customers scanning
              the QR code will see &ldquo;This service is currently unavailable&rdquo;.
              No existing data or review records will be deleted.
            </>
          )}
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (isConfirmed && !busy) {
              onConfirm(confirmInput);
            }
          }}
          className="mt-5"
        >
          <label
            htmlFor="access-confirm-input"
            className="block text-xs font-semibold text-stone-800 mb-1.5"
          >
            Type <code className="rounded bg-stone-100 px-1.5 py-0.5 text-[#B85422]">yes</code> to confirm:
          </label>
          <input
            id="access-confirm-input"
            type="text"
            autoFocus
            value={confirmInput}
            onChange={(e) => setConfirmInput(e.target.value)}
            placeholder="yes"
            disabled={busy}
            className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 outline-none focus:border-[#B85422]"
          />

          {error && (
            <p className="mt-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="mt-5 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onCancel}
              disabled={busy}
              className="rounded-xl border border-stone-200 bg-white px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!isConfirmed || busy}
              className="rounded-xl bg-[#B85422] px-4 py-2 text-xs font-semibold text-white hover:bg-[#9E461B] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {busy ? "Updating..." : `Confirm ${actionLabel}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
