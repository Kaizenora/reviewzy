import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Reviewzy · More Google reviews from every customer",
  description:
    "No app for customers, setup in 2 minutes. Turn customer visits into authentic Google reviews with branded QR standees and guided review drafts.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#F8F7F4",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased bg-[#F8F7F4] text-[#181715]">{children}</body>
    </html>
  );
}
