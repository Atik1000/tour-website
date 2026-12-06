import type React from "react"
import type { Metadata } from "next"

// The page itself is a client component, so its SEO tags live here.
export const metadata: Metadata = {
  title: "Terms & Conditions | City Rome Tickets",
  description:
    "The terms that apply when you book tours and tickets with City Rome Tickets, covering payments, cancellations, refunds and participant responsibilities.",
  alternates: { canonical: "/terms-and-conditions" },
}

export default function TermsAndConditionsLayout({ children }: { children: React.ReactNode }) {
  return children
}
