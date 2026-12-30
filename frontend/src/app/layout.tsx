import { siteConfig } from "@/config/site";
import { FeedbackProvider } from "@/providers/FeedbackProvider";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { createPageMetadata } from "@/config/seo";
import { AuthProvider } from "@/providers/AuthProvider";
import { PreferencesProvider } from "@/providers/PreferencesProvider";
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
  ...createPageMetadata(),
  metadataBase: new URL(siteConfig.url),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      suppressHydrationWarning
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <script>{`try {
          const {theme} = JSON.parse(localStorage.getItem("devdraft:preferences") || "{}");
          if (theme === "Light" || (theme === "System" && matchMedia("(prefers-color-scheme: light)").matches))
            document.documentElement.dataset.theme = "Light";
        } catch {}`}</script>
        <AuthProvider>
          <FeedbackProvider>
            <PreferencesProvider>
              <Navbar />
              {children}
              <Footer />
            </PreferencesProvider>
          </FeedbackProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
