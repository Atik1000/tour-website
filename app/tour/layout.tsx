import type React from "react"
import type { Metadata } from "next"

// The page itself is a client component, so its SEO tags live here.
export const metadata: Metadata = {
  title: "Rome Tours, Tickets & Experiences | City Rome Tickets",
  description:
    "See every Rome tour and ticket in one place: Colosseum, Vatican Museums, St. Peter's Basilica and more. Compare prices, check dates and book online.",
  alternates: { canonical: "/tour" },
}

export default function TourLayout({ children }: { children: React.ReactNode }) {
  return children
}
