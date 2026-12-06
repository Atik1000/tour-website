import type React from "react"
import type { Metadata } from "next"

// The page itself is a client component, so its SEO tags live here.
export const metadata: Metadata = {
  title: "Account Settings | City Rome Tickets",
  description:
    "Update your City Rome Tickets profile and view your bookings and account preferences.",
  robots: { index: false, follow: true },
}

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return children
}
