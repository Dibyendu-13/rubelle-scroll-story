import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Providers } from "./providers";
import "../styles.css";
import "../site.css";

export const metadata: Metadata = {
  title: { default: "Rubelle — Strawberry Slow Melt", template: "%s — Rubelle" },
  description:
    "Rubelle Strawberry Slow Melt: a strawberry melts into coulis, pours into cream and becomes a shortcake as you scroll.",
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon-32.png", type: "image/png", sizes: "32x32" },
    ],
    apple: "/apple-touch-icon.png",
  },
  appleWebApp: { capable: true, title: "Rubelle", statusBarStyle: "black" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#1e0708" };

export default function RootLayout({ children }: { children: ReactNode }) {
  // The scroll engine adds classes to <html> and <body> after load, hence suppressHydrationWarning.
  return (
    <html lang="en" className="rv-pending" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
