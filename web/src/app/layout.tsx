import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Wavepin | Live Signals. Exact Counts.",
    template: "%s | Wavepin",
  },
  description:
    "Live Signals. Exact Counts. Dual-validated passenger counting, GPS tracking, and revenue protection for public transport.",
  icons: {
    icon: "/logo.svg",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background font-sans antialiased">
        {children}
      </body>
    </html>
  );
}
