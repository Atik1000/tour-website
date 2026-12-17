import Navbar from "@/components/navbar"
import HeroCarousel from "@/components/hero-carousel"
import ToursSection from "@/components/tours-section"
import Footer from "@/components/footer"
import Blogs from "@/components/BlogSection"
import Video from "@/components/video_back"
import { getHomepageImages } from "@/lib/site-images"

export default async function Home() {
  const images = await getHomepageImages()
  return (
    <main className="w-full">
      <Navbar />
      <HeroCarousel image={images.hero} />
      <ToursSection />
      <Video image={images.cta} />
      <Blogs />
      <Footer />
    </main>
  )
}
