import {
  Space_Grotesk,
  Plus_Jakarta_Sans,
  Inter,
  JetBrains_Mono,
} from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/components/providers/StoreProvider";
import { StorefrontChrome } from "@/components/layout/StorefrontChrome";
import { Toast } from "@/components/layout/Toast";
import { ScrollToTopOnRoute } from "@/components/layout/ScrollToTopOnRoute";
import { InitialBrandSplash, TopNavigationProgressBar } from "@/components/ui/LoadingSystem";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["700"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-plus-jakarta-sans",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "600"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["500"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata = {
  title: "NEHA ENTERPRISES — Everything Tech. Anything Possible.",
  description:
    "Discover the latest electronics, smarter appliances and powerful custom computers — Neha Enterprises V3 Digital Playground.",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`scroll-smooth ${spaceGrotesk.variable} ${plusJakartaSans.variable} ${inter.variable} ${jetbrainsMono.variable}`}
    >
      <body className="bg-surface text-on-surface font-body antialiased overflow-x-hidden">
        <StoreProvider>
          <TopNavigationProgressBar />
          <InitialBrandSplash />
          <ScrollToTopOnRoute />
          <StorefrontChrome>{children}</StorefrontChrome>
          <Toast />
        </StoreProvider>
      </body>
    </html>
  );
}
