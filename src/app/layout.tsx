import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { AppProviders } from "@/components/providers/AppProviders";
import { Header } from "@/components/layout/Header";
import { BottomNav } from "@/components/layout/BottomNav";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Tripmate — AI-Powered Trip Planning",
    template: "%s · Tripmate",
  },
  description:
    "Plan trips effortlessly with AI itineraries, live flight and hotel comparisons, and curated destinations powered by real-time travel data.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#eef6fa" },
    { media: "(prefers-color-scheme: dark)", color: "#04101a" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

// Runs before paint to prevent light/dark mode flash (FOUC)
const themeInitScript = `
(function () {
  try {
    var stored = window.localStorage.getItem('tripmate-theme');
    var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (stored === 'dark' || (!stored && prefersDark)) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={plusJakarta.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="font-sans antialiased">
        <a href="#main-content" className="skip-link">
          Skip to content
        </a>
        <div className="tripmate-backdrop" aria-hidden="true" />
        <AppProviders>
          <div className="relative flex min-h-dvh flex-col">
            <Header />
            <main
              id="main-content"
              className="pb-safe-nav mx-auto w-full max-w-6xl flex-1 px-3.5 pt-5 sm:px-6 sm:pt-9 2xl:max-w-7xl"
            >
              {children}
            </main>
            <BottomNav />
          </div>
        </AppProviders>
      </body>
    </html>
  );
}
