import type React from "react"
import type { Metadata } from "next"

// The page itself is a client component, so its SEO tags live here.
export const metadata: Metadata = {
  title: "Your Cart | City Rome Tickets",
  description:
    "Review the Rome tours and tickets you have selected before you check out with City Rome Tickets.",
  robots: { index: false, follow: true },
}

export default function CartLayout({ children }: { children: React.ReactNode }) {
  return children
}
