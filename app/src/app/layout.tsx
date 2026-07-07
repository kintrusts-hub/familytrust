import type { Metadata } from "next";
import { Geist, Geist_Mono, Playfair_Display } from "next/font/google";
import { ThemeProvider } from "next-themes";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const playfairDisplay = Playfair_Display({
  variable: "--font-display",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Kintrusts — Wills & Trusts, made clear",
  description: "A guided, self-help way to create your Will, Living Trust, and related documents.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${playfairDisplay.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col items-center">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          {/* One shared bordered shell, same max-width on every page (public and
              private) — individual pages/components no longer set their own
              mx-auto max-w-* on Header/Footer, so the frame can't drift out of
              sync between pages. */}
          <div className="module-panel flex min-h-screen w-full max-w-5xl flex-col overflow-hidden">
            <Header />
            <div className="flex flex-1 flex-col">{children}</div>
            <Footer />
          </div>
        </ThemeProvider>
      </body>
    </html>
  );
}
