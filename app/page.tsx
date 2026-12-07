"use client";

import React from "react";
import CustomerReviewFlow from "@/components/CustomerReviewFlow";
import { DEFAULT_SHOPS } from "@/lib/default-shops";

// Root URL always shows the demo (Cafe Mokka).
// Real businesses are served at /r/[slug] from Supabase.
export default function HomePage() {
  return (
    <main>
      <CustomerReviewFlow shop={DEFAULT_SHOPS[0]} isDemo={true} />
    </main>
  );
}
