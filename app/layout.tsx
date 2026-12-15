import type React from "react"
import type { Metadata, Viewport } from "next"
import { IBM_Plex_Mono, VT323 } from "next/font/google"
import { Suspense } from "react"
import { Analytics } from "@vercel/analytics/next"
import { Navigation } from "@/components/navigation"
import { Footer } from "@/components/footer"
import { BackToTopButton } from "@/components/back-to-top-button"
import { ServiceAlertBanner } from "@/components/service-alert-banner"
import { SeasonLaunchBanner } from "@/components/season-launch-banner"
import "./globals.css"

const terminal = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-terminal",
})
const vt = VT323({ subsets: ["latin"], weight: "400", variable: "--font-vt" })

export const metadata: Metadata = {
  title: "KT Open Play",
  description: "Track Warhammer 40k Kill Team battles and view global statistics",
  generator: "v0.app",
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/favicon.svg", type: "image/svg+xml", sizes: "32x32" },
    ],
    shortcut: "/favicon.svg",
    apple: "/icon.svg",
  },
}

export const viewport: Viewport = {
  themeColor: "#0a130c",
  colorScheme: "dark",
  viewportFit: "cover",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`dark bg-background ${terminal.variable} ${vt.variable}`}>
      <body className="font-sans flex min-h-screen flex-col">
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[env(safe-area-inset-top)] bg-background"
        />
        <ServiceAlertBanner />
        <SeasonLaunchBanner />
        <Navigation />
        <main className="flex-1">
          <Suspense fallback={<div>Loading...</div>}>{children}</Suspense>
        </main>
        <Footer />
        <BackToTopButton />
        <Analytics />
      </body>
    </html>
  )
}
