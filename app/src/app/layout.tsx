import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ThemeProvider } from "next-themes";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { KiraChat } from "@/components/kira-chat";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "KinTrusts — Wills & Trusts, made clear",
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
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-dvh flex-col items-center px-4 py-8 sm:px-10 sm:py-16">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          {/* One shared bordered shell, same max-width on every page (public and
              private) — individual pages/components no longer set their own
              mx-auto max-w-* on Header/Footer, so the frame can't drift out of
              sync between pages. app-shell adds the elevated drop shadow that
              lifts it off the gradient backdrop set on body (globals.css).
              flex-1 (not min-h-screen) so the shell fills the space left
              inside body's own padding instead of demanding a full extra
              viewport height on top of it. */}
          <div className="module-panel app-shell flex w-full max-w-5xl flex-1 flex-col overflow-hidden">
            <Header />
            <div className="flex flex-1 flex-col">{children}</div>
            <Footer />
          </div>
          <KiraChat />
        </ThemeProvider>
      </body>
    </html>
  );
}
