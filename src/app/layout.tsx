import type { Metadata, Viewport } from "next";
import { Archivo, Fraunces, Inter } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/components/ui/Toast";

const archivo = Archivo({
  subsets: ["latin"],
  variable: "--font-archivo",
  display: "swap",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
  axes: ["opsz", "SOFT", "WONK"],
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: process.env.NEXT_PUBLIC_APP_URL
    ? new URL(process.env.NEXT_PUBLIC_APP_URL)
    : undefined,
  title: {
    default: "Voyara — Discover Places. Create Stories.",
    template: "%s · Voyara",
  },
  description:
    "Voyara is a premium travel & tourism booking platform — cinematic destinations, curated tour packages and a completely simulated demo checkout.",
  openGraph: {
    title: "Voyara — Discover Places. Create Stories.",
    description:
      "Curated journeys across India and the world. Book destinations, tour packages and experiences.",
    type: "website",
    siteName: "Voyara",
  },
  robots: { index: false, follow: false }, // demo application
};

export const viewport: Viewport = {
  themeColor: "#0a0f1e",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${archivo.variable} ${fraunces.variable} ${inter.variable}`}
    >
      <body className="antialiased">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
