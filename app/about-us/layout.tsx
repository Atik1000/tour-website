import type React from "react"
import type { Metadata } from "next"

// The page itself is a client component, so its SEO tags live here.
export const metadata: Metadata = {
  title: "About Us | City Rome Tickets",
  description:
    "Get to know City Rome Tickets, a Rome-based tour service offering carefully designed tours of the Colosseum, the Vatican and the city's best-known landmarks.",
  alternates: { canonical: "/about-us" },
}

export default function AboutUsLayout({ children }: { children: React.ReactNode }) {
  return children
}
