import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { AppShell } from "@/components/shell/app-shell";
import { RegisterServiceWorker } from "@/components/shell/register-service-worker";
import "./globals.css";

export const metadata: Metadata = {
  title: "Muslim Productivity App",
  description: "Track salah, Quran, daily goals and Ramadan in one calm place.",
  appleWebApp: { capable: true, title: "Muslim Prod", statusBarStyle: "default" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

// Runs before the first paint so the saved theme never flashes.
const themeScript = `try{var t=localStorage.getItem("theme");}catch(e){}
document.documentElement.dataset.theme=t||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={GeistSans.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="antialiased">
        <AppShell>{children}</AppShell>
        <RegisterServiceWorker />
      </body>
    </html>
  );
}
