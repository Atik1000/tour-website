import type { Metadata } from "next"
import Navbar from "@/components/navbar"
import Footer from "@/components/footer"
import TourDetailPage from "@/components/tour-detail-page"
import { getTourSeo, metaDescription } from "@/lib/tour-seo"
import { mediaUrl } from "@/lib/media"

type Props = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { id } = await params
    const tour = await getTourSeo(id)
    if (!tour) {
        return {
            title: "Tour Details | City Rome Tickets",
            description: "See what this Rome tour includes, its price and available dates, and book online with City Rome Tickets.",
            alternates: { canonical: `/tour/${id}` },
        }
    }
    const description =
        metaDescription(tour.description || tour.full_description || "") ||
        `Book ${tour.title} online with City Rome Tickets.`
    const image = mediaUrl(tour.images?.[0]?.file)
    return {
        title: `${tour.title} | City Rome Tickets`,
        description,
        alternates: { canonical: `/tour/${tour.id}` },
        openGraph: {
            title: tour.title,
            description,
            images: image ? [image] : undefined,
        },
    }
}

export default async function TourPage({ params }: Props) {
    const { id } = await params
    return (
        <main className="w-full">
            <Navbar />
            <TourDetailPage tourId={Number.parseInt(id)} />
            <Footer />
        </main>
    )
}
