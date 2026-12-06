import type React from "react"
import type { Metadata } from "next"

// The page itself is a client component, so its SEO tags live here.
export const metadata: Metadata = {
  title: "Rome Travel Blog: Guides, Tips & Itineraries | City Rome Tickets",
  description:
    "Practical Rome travel guides from City Rome Tickets: what to see first, how to plan your days, and how to visit the Colosseum and Vatican without long lines.",
  alternates: { canonical: "/blog" },
}

export default function BlogLayout({ children }: { children: React.ReactNode }) {
  return children
}
