import type { Metadata, Viewport } from "next";
import { Barlow_Condensed, Sora } from "next/font/google";
import { Toaster } from "sonner";
import { MotionProvider } from "@/components/motion/motion-provider";
import "./globals.css";

const sora = Sora({ variable: "--font-sora", subsets: ["latin", "latin-ext"] });
const barlow = Barlow_Condensed({ variable: "--font-barlow", subsets: ["latin", "latin-ext"], weight: ["500", "600"] });

export const metadata: Metadata = {
  title: { default: "TruckGo, le transport routier en Tunisie", template: "%s | TruckGo" },
  description: "Réservez une place dans un camion qui part déjà vers votre destination. Prix négociable, chauffeurs vérifiés, partout en Tunisie.",
};

export const viewport: Viewport = { themeColor: "#000000", colorScheme: "dark" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr" className={`${sora.variable} ${barlow.variable}`}>
      <body className="flex min-h-dvh flex-col antialiased">
        <a href="#contenu" className="sr-only z-100 rounded-full bg-cream px-5 py-3 text-black focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
          Aller au contenu
        </a>
        <MotionProvider>{children}</MotionProvider>
        <Toaster theme="dark" position="top-center" richColors toastOptions={{ style: { fontFamily: "var(--font-sans)" } }} />
      </body>
    </html>
  );
}
