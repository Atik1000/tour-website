import type React from "react"
import type { Metadata } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import "./globals.css"
import StoreProvider from "@/components/StoreProvider"
import { LanguageProvider } from "@/components/LanguageProvider"
import GoogleTranslate from "@/components/GoogleTranslate"
import DiscountModal from "@/components/discount-modal"
import { CompanyInfoProvider } from "@/components/CompanyInfoProvider"
import { getSiteCompanyInfo } from "@/lib/company"

const _geist = Geist({ subsets: ["latin"] })
const _geistMono = Geist_Mono({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "City Rome Tickets - Rome Tours, Tickets & Experiences",
  description:
    "Book Rome tours and tickets online with City Rome Tickets: Colosseum, Vatican Museums, St. Peter's Basilica and more, with easy booking and local support.",
  metadataBase: new URL("https://cityrometickets.com"),
  generator: "v0.app",
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/favicon-32x32.png', type: 'image/png', sizes: '32x32' },
      { url: '/favicon-16x16.png', type: 'image/png', sizes: '16x16' },
    ],
    apple: '/apple-touch-icon.png',
  },
  manifest: '/site.webmanifest',
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  // Email, phone and social links are edited in the admin panel (Settings → Company Info).
  const companyInfo = await getSiteCompanyInfo()

  return (
    <html lang="en">
      <body className={`font-sans antialiased`}>
        <CompanyInfoProvider value={companyInfo}>
          <LanguageProvider>
            <StoreProvider>
              <GoogleTranslate />
              <DiscountModal />
              {children}
            </StoreProvider>
          </LanguageProvider>
        </CompanyInfoProvider>
        <Analytics />
      </body>
    </html>
  )
}
