import Navbar from "@/components/navbar"
import HeroCarousel from "@/components/hero-carousel"
import ToursSection from "@/components/tours-section"
import Footer from "@/components/footer"
import Blogs from "@/components/BlogSection"
import Video from "@/components/video_back"

export default function Home() {
  return (
    <main className="w-full">
      <Navbar />
      <HeroCarousel />
      <ToursSection />
      <Video/>
      <Blogs />
      <Footer />
    </main>
  )
}
