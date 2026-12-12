import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Rack-It-Up 2026",
    template: "%s · Rack-It-Up 2026",
  },
  description:
    "An AI-powered study workspace for understanding, revising, and mastering complex subjects.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
