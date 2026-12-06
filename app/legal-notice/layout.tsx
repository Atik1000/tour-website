import type React from "react"
import type { Metadata } from "next"

// The page itself is a client component, so its SEO tags live here.
export const metadata: Metadata = {
  title: "Legal Notice | City Rome Tickets",
  description:
    "Legal details for the City Rome Tickets website, including the site operator, intellectual property rights and limitation of liability.",
  alternates: { canonical: "/legal-notice" },
}

export default function LegalNoticeLayout({ children }: { children: React.ReactNode }) {
  return children
}
