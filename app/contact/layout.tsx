import type React from "react"
import type { Metadata } from "next"

// The page itself is a client component, so its SEO tags live here.
export const metadata: Metadata = {
  title: "Contact Us | City Rome Tickets",
  description:
    "Need help with a booking or planning your time in Rome? Reach the City Rome Tickets team by email, phone or WhatsApp and get a quick answer.",
  alternates: { canonical: "/contact" },
}

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children
}
