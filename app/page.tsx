import React from "react";
import Link from "next/link";
import { getPlatformStats } from "@/lib/supabase";
import { ArrowRight, QrCode, CheckCircle2, Phone, MessageSquare, Building2, User } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function LandingPage() {
  const stats = await getPlatformStats();

  const contactName = process.env.NEXT_PUBLIC_CONTACT_NAME || "Sidharth Gadhave";
  const companyName = process.env.NEXT_PUBLIC_COMPANY_NAME || "Kaizenora";
  const contactPhone = (process.env.NEXT_PUBLIC_CONTACT_PHONE || "").trim();
  const contactWhatsapp = (process.env.NEXT_PUBLIC_CONTACT_WHATSAPP || "").trim();
  const contactEmail = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "sidharthgadhave04@gmail.com";
  const monthlyPrice = (process.env.NEXT_PUBLIC_PRICING_MONTHLY || "").trim();

  const faqs = [
    {
      q: "Do customers need to download an app or create an account?",
      a: "No. Customers scan the counter QR code using their phone camera, pick their visit highlights in a browser, and tap once to open Google.",
    },
    {
      q: "Is every customer shown the exact same review flow?",
      a: "Yes. Every customer sees the same star rating selector, highlight options, suggested review draft, and Google link regardless of which rating they select.",
    },
    {
      q: "Can customers edit the suggested review before posting?",
      a: "Yes. The review draft is a standard editable text box so customers can change any words or add details before copying it to Google.",
    },
    {
      q: "How long does onboarding take for a store?",
      a: "About 2 minutes. Add the store name, logo, Place ID or direct Google review link, and download your A6 or A5 counter QR standee.",
    },
    {
      q: "Can a store's QR access be paused temporarily?",
      a: "Yes. Administrators can switch any store's access off or back on at any time without deleting existing store settings or records.",
    },
  ];

  return (
    <div className="min-h-screen bg-[#F8F7F4] text-[#181715]">
      {/* Top Bar */}
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#B85422] text-sm font-semibold text-white">
              R
            </span>
            <span className="text-base font-semibold tracking-tight text-stone-900">
              Reviewzy
            </span>
          </div>

          <nav className="flex items-center gap-5 text-xs font-medium text-stone-600">
            <a href="#how-it-works" className="hover:text-stone-900">
              How it works
            </a>
            <a href="#pricing" className="hover:text-stone-900">
              Pricing
            </a>
            <a href="#faq" className="hover:text-stone-900">
              FAQ
            </a>
            <a href="#contact" className="hover:text-stone-900">
              Contact
            </a>
            <Link
              href="/r/cafe-mokka"
              className="rounded-lg bg-[#B85422] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#9E461B] transition-colors"
            >
              Live Demo
            </Link>
          </nav>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto max-w-5xl px-5 pt-14 pb-12 sm:pt-20 sm:pb-16">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#B85422]">
              Counter QR Review System for Local Businesses
            </p>
            <h1 className="mt-3 text-3xl sm:text-5xl font-semibold tracking-tight text-stone-900 leading-[1.12]">
              More Google reviews from every customer
            </h1>
            <p className="mt-4 text-base sm:text-lg text-stone-600 leading-relaxed">
              No app for customers, setup in 2 minutes. Give visitors a clean counter QR standee that helps them draft and post their Google feedback before leaving your store.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href="#contact"
                className="inline-flex items-center gap-2 rounded-xl bg-[#B85422] px-6 py-3.5 text-sm font-semibold text-white hover:bg-[#9E461B] transition-colors"
              >
                <span>Request store setup</span>
                <ArrowRight className="h-4 w-4" />
              </a>
              <Link
                href="/r/cafe-mokka"
                className="inline-flex items-center gap-2 rounded-xl border border-stone-300 bg-white px-5 py-3.5 text-sm font-semibold text-stone-800 hover:border-stone-500 transition-colors"
              >
                <span>Open interactive preview</span>
              </Link>
              <Link
                href="/r/cafe-mokka/qr"
                className="inline-flex items-center gap-1.5 px-3 py-3 text-sm font-medium text-stone-600 hover:text-stone-900"
              >
                <QrCode className="h-4 w-4 text-[#B85422]" />
                <span>View sample QR standee</span>
              </Link>
            </div>
          </div>

          {/* Proof Strip — Strictly Real Numbers Only */}
          <div className="mt-12 grid grid-cols-2 sm:grid-cols-4 gap-4 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
            <div>
              <p className="text-2xl font-semibold tabular-nums text-stone-900">
                {stats.activeShopsCount}
              </p>
              <p className="mt-1 text-xs text-stone-500">
                Active stores configured in database
              </p>
            </div>
            <div>
              <p className="text-2xl font-semibold tabular-nums text-stone-900">
                {stats.draftsGeneratedCount}
              </p>
              <p className="mt-1 text-xs text-stone-500">
                Customer review flows completed
              </p>
            </div>
            <div>
              <p className="text-2xl font-semibold tabular-nums text-stone-900">
                0
              </p>
              <p className="mt-1 text-xs text-stone-500">
                Apps required for customers
              </p>
            </div>
            <div>
              <p className="text-2xl font-semibold tabular-nums text-stone-900">
                2 min
              </p>
              <p className="mt-1 text-xs text-stone-500">
                Store setup &amp; QR standee download
              </p>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="border-t border-stone-200 bg-white py-14">
          <div className="mx-auto max-w-5xl px-5">
            <h2 className="text-2xl font-semibold tracking-tight text-stone-900">
              How it works
            </h2>
            <p className="mt-1.5 text-sm text-stone-600">
              Three straightforward steps at your billing desk or reception.
            </p>

            <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  step: "01",
                  title: "Scan",
                  body: "Place your custom A6 or A5 standee at the counter. Customers point their phone camera at the QR code — no app or login needed.",
                },
                {
                  step: "02",
                  title: "Pick",
                  body: "Customers tap their star rating, select what stood out during their visit, and review or edit the suggested review draft.",
                },
                {
                  step: "03",
                  title: "Post",
                  body: "One tap copies the text and opens Google's direct write-a-review box so they can paste and publish immediately.",
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="rounded-xl border border-stone-200 bg-[#F8F7F4] p-6"
                >
                  <span className="text-xs font-semibold text-[#B85422]">
                    Step {item.step}
                  </span>
                  <h3 className="mt-2 text-lg font-semibold text-stone-900">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-stone-600">
                    {item.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Plain Pricing */}
        <section id="pricing" className="border-t border-stone-200 py-14">
          <div className="mx-auto max-w-5xl px-5">
            <h2 className="text-2xl font-semibold tracking-tight text-stone-900">
              Plain pricing
            </h2>
            <p className="mt-1.5 text-sm text-stone-600">
              Straightforward per-location service without hidden add-ons.
            </p>

            <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm flex flex-col justify-between">
                <div>
                  <h3 className="text-base font-semibold text-stone-900">
                    Single Store
                  </h3>
                  <p className="mt-2 text-2xl font-semibold text-stone-900">
                    {monthlyPrice || "Quoted per store"}
                  </p>
                  <p className="mt-1 text-xs text-stone-500">
                    Complete counter setup for one retail shop, clinic, or restaurant.
                  </p>
                  <ul className="mt-5 space-y-2.5 text-sm text-stone-700">
                    {[
                      "Dedicated customer review link and QR code with your store logo",
                      "Print-ready A6 and A5 standee files (PDF and PNG)",
                      "Direct Google write-a-review dialog link",
                      "Private Google review report dashboard",
                    ].map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <CheckCircle2 className="h-4 w-4 text-[#B85422] flex-shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <a
                  href="#contact"
                  className="mt-6 inline-flex items-center justify-center rounded-xl bg-[#B85422] px-5 py-3 text-sm font-semibold text-white hover:bg-[#9E461B] transition-colors"
                >
                  Enquire for single store
                </a>
              </div>

              <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm flex flex-col justify-between">
                <div>
                  <h3 className="text-base font-semibold text-stone-900">
                    Multi-Branch Businesses
                  </h3>
                  <p className="mt-2 text-2xl font-semibold text-stone-900">
                    Custom multi-branch rate
                  </p>
                  <p className="mt-1 text-xs text-stone-500">
                    Separate QR codes, logos, and reports for every branch location.
                  </p>
                  <ul className="mt-5 space-y-2.5 text-sm text-stone-700">
                    {[
                      "Independent QR standee and review link per branch",
                      "Isolated store-level Google Business reporting",
                      "Central admin access toggle and audit history",
                      "Guided onboarding and print file preparation",
                    ].map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <CheckCircle2 className="h-4 w-4 text-[#B85422] flex-shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <a
                  href="#contact"
                  className="mt-6 inline-flex items-center justify-center rounded-xl border border-stone-300 bg-white px-5 py-3 text-sm font-semibold text-stone-800 hover:border-stone-500 transition-colors"
                >
                  Contact for multi-branch
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="border-t border-stone-200 bg-white py-14">
          <div className="mx-auto max-w-5xl px-5">
            <h2 className="text-2xl font-semibold tracking-tight text-stone-900">
              Frequently asked questions
            </h2>
            <div className="mt-6 divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-[#F8F7F4]">
              {faqs.map((item) => (
                <div key={item.q} className="p-5 sm:p-6">
                  <h3 className="text-sm font-semibold text-stone-900">{item.q}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-stone-600">
                    {item.a}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Contact Details */}
        <section id="contact" className="border-t border-stone-200 py-14">
          <div className="mx-auto max-w-5xl px-5">
            <div className="rounded-2xl border border-stone-200 bg-white p-6 sm:p-8 shadow-sm">
              <h2 className="text-2xl font-semibold tracking-tight text-stone-900">
                Contact for onboarding
              </h2>
              <p className="mt-1.5 text-sm text-stone-600">
                Reach out directly to configure your store QR standees and Google review link.
              </p>

              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-xl border border-stone-200 bg-[#F8F7F4] p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-stone-500">
                    <User className="h-3.5 w-3.5 text-[#B85422]" />
                    <span>Name</span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-stone-900">
                    {contactName}
                  </p>
                </div>

                <div className="rounded-xl border border-stone-200 bg-[#F8F7F4] p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-stone-500">
                    <Building2 className="h-3.5 w-3.5 text-[#B85422]" />
                    <span>Company</span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-stone-900">
                    {companyName}
                  </p>
                </div>

                <div className="rounded-xl border border-stone-200 bg-[#F8F7F4] p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-stone-500">
                    <Phone className="h-3.5 w-3.5 text-[#B85422]" />
                    <span>Phone</span>
                  </div>
                  {contactPhone ? (
                    <a
                      href={`tel:${contactPhone.replace(/\s+/g, "")}`}
                      className="mt-1.5 block text-sm font-semibold text-[#B85422] hover:underline"
                    >
                      {contactPhone}
                    </a>
                  ) : (
                    <p className="mt-1.5 text-xs text-stone-600">
                      {contactEmail}
                    </p>
                  )}
                </div>

                <div className="rounded-xl border border-stone-200 bg-[#F8F7F4] p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-stone-500">
                    <MessageSquare className="h-3.5 w-3.5 text-[#B85422]" />
                    <span>WhatsApp</span>
                  </div>
                  {contactWhatsapp ? (
                    <a
                      href={`https://wa.me/${contactWhatsapp.replace(/[^0-9]/g, "")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1.5 block text-sm font-semibold text-[#B85422] hover:underline"
                    >
                      {contactWhatsapp}
                    </a>
                  ) : (
                    <p className="mt-1.5 text-xs text-stone-600">
                      Available upon request via {contactEmail}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-stone-200 bg-white py-6">
        <div className="mx-auto flex max-w-5xl flex-col sm:flex-row items-center justify-between gap-3 px-5 text-xs text-stone-500">
          <span>
            © {new Date().getFullYear()} {companyName} · Reviewzy
          </span>
          <div className="flex items-center gap-4">
            <Link href="/r/cafe-mokka" className="hover:text-stone-900">
              Customer Demo
            </Link>
            <Link href="/sidadmin-18" className="hover:text-stone-900">
              Admin Sign In
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
