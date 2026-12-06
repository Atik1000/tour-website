import type React from "react"
import type { Metadata } from "next"

// The page itself is a client component, so its SEO tags live here.
export const metadata: Metadata = {
  title: "Privacy Policy | City Rome Tickets",
  description:
    "Read how City Rome Tickets collects, uses and protects your personal information when you visit our website and book tours and tickets in Rome.",
  alternates: { canonical: "/privacy-policy" },
}

export default function PrivacyPolicyLayout({ children }: { children: React.ReactNode }) {
  return children
}
