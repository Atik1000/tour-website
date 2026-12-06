import type { Metadata } from "next"
import Navbar from "@/components/navbar"
import Footer from "@/components/footer"
import TourAvailabilityPage from "@/components/tour-availability-page"
import { getTourSeo } from "@/lib/tour-seo"

type Props = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { id } = await params
    const tour = await getTourSeo(id)
    // A booking step of the tour page; the tour page is the one to rank.
    const alternates = { canonical: `/tour/${id}` }
    if (!tour) {
        return {
            title: "Check Availability | City Rome Tickets",
            description: "Pick a date and time and book your Rome tour online with City Rome Tickets.",
            alternates,
        }
    }
    return {
        title: `Check Availability: ${tour.title} | City Rome Tickets`,
        description: `Pick a date and time and book ${tour.title} online with City Rome Tickets.`,
        alternates,
    }
}

export default async function Page({ params }: Props) {
    const { id } = await params
    return (
        <main className="w-full">
            <Navbar />
            <TourAvailabilityPage tourId={Number.parseInt(id)} />
            <Footer />
        </main>
    )
}
