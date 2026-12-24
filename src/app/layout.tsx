import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Suspense } from "react";
import { Splash } from "@/components/brand/splash";
import { AppShell } from "@/components/shell/app-shell";
import { RegisterServiceWorker } from "@/components/shell/register-service-worker";
import "./globals.css";

const instrument = localFont({ src: "./fonts/instrument-sans.woff2", weight: "400 700", variable: "--font-instrument", display: "swap" });
const naskh = localFont({ src: "./fonts/noto-naskh-arabic.woff2", weight: "400 700", variable: "--font-naskh", display: "swap", preload: false });

export const metadata: Metadata = {
  title: { default: "NIYYAH: live with intention", template: "%s · NIYYAH" },
  description: "Prayer, Quran, habits and goals in one calm place. Build habits, strengthen faith and make every day meaningful.",
  applicationName: "NIYYAH",
  appleWebApp: { capable: true, title: "NIYYAH", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // On Android the page shrinks above the keyboard, so nothing hides behind it.
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f5ef" },
    { media: "(prefers-color-scheme: dark)", color: "#131714" },
  ],
};

// Runs before the first paint so the saved appearance never flashes.
const themeScript = `try{var t=localStorage.getItem("theme");if(localStorage.getItem("glass")==="solid")document.documentElement.dataset.glass="solid";}catch(e){}
document.documentElement.dataset.theme=t==="light"||t==="dark"?t:(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${instrument.variable} ${naskh.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="antialiased">
        <div className="status-edge" aria-hidden />
        {/* The address of one Circle is known only in the browser. Every other page is ready in what the server sends. */}
        <Suspense fallback={<Splash />}><AppShell>{children}</AppShell></Suspense>
        <RegisterServiceWorker />
      </body>
    </html>
  );
}
