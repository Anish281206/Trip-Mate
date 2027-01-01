import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { AppProviders } from "@/components/providers/AppProviders";
import { Header } from "@/components/layout/Header";
import { BottomNav } from "@/components/layout/BottomNav";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Tripmate — Live-Fare Trip Planning",
    template: "%s · Tripmate",
  },
  description:
    "Plan trips with real-time flights, hotels, and local spots from BOM in INR, with side-by-side provider comparison and downloadable PDF itineraries.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f7fa" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0d14" },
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
    <html
      lang="en"
      className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="font-sans antialiased">
        <a href="#main-content" className="skip-link">
          Skip to content
        </a>
        <div className="tripmate-backdrop" aria-hidden="true" />
        <AppProviders>
          <div className="flex min-h-dvh flex-col">
            <Header />
            <main
              id="main-content"
              className="pb-safe-nav mx-auto w-full max-w-6xl flex-1 px-4 pt-6 sm:px-6 sm:pt-8 2xl:max-w-7xl"
            >
              {children}
            </main>
          </div>
          <BottomNav />
        </AppProviders>
      </body>
    </html>
  );
}
