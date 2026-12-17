"use client"

import { useEffect, useState, useRef } from "react"
import { Search, CalendarDays, ChevronDown, ArrowRight } from "lucide-react"
import { format } from "date-fns"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useRouter } from "next/navigation"
import { API_BASE_URL } from "@/services/authService";
import { mediaUrl } from "@/lib/media"
interface TourSuggestion {
  id: number
  title: string
  price_adult: number
  duration?: string
  images?: { file: string }[]
  featured_image?: string
}

/** `image`: hero picture chosen in the admin; "" = rotate the built-in slides. */
export default function HeroCarousel({ image = "" }: { image?: string }) {
  const [currentSlide, setCurrentSlide] = useState(0)
  const [searchQuery, setSearchQuery] = useState("")
  const [date, setDate] = useState<Date | undefined>(undefined)
  const [dateOpen, setDateOpen] = useState(false)
  const [suggestions, setSuggestions] = useState<TourSuggestion[]>([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const router = useRouter()

  const slides = image
    ? [{ image, alt: "Rome" }]
    : [
        { image: "/images/carousel2.jpg", alt: "Rome" },
        { image: "/images/carousel1.jpg", alt: "Rome" },
      ]

  useEffect(() => {
    if (slides.length < 2) return
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length)
    }, 5000)
    return () => clearInterval(timer)
  }, [slides.length])

  // Handle outside click to close suggestions
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setShowSuggestions(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [])

  // Debounce search
  useEffect(() => {
    const delayDebounceFn = setTimeout(async () => {
      if (searchQuery.trim().length > 0) {
        setIsLoading(true)
        try {
          const response = await fetch(
            `${API_BASE_URL}/tour/plan/?search=${encodeURIComponent(searchQuery)}`
          )
          if (response.ok) {
            const data = await response.json()
            // Assuming the API returns { data: [...] } or just [...]
            setSuggestions(data.results || data || [])
            setShowSuggestions(true)
          }
        } catch (error) {
          console.error("Error fetching suggestions:", error)
        } finally {
          setIsLoading(false)
        }
      } else {
        setSuggestions([])
        setShowSuggestions(false)
      }
    }, 500) // 500ms debounce

    return () => clearTimeout(delayDebounceFn)
  }, [searchQuery])

  const handleSuggestionClick = (id: number) => {
    setShowSuggestions(false)
    router.push(`/tour/${id}`)
  }

  // Same listing URL as before; the date rides along as ?date=yyyy-MM-dd.
  const handleSearch = () => {
    const params = new URLSearchParams()
    if (searchQuery.trim()) params.set("search", searchQuery.trim())
    if (date) params.set("date", format(date, "yyyy-MM-dd"))
    const query = params.toString()
    router.push(query ? `/tour?${query}` : "/tour")
  }

  const getImageSrc = (tour: TourSuggestion) => {
    if (tour.featured_image) return mediaUrl(tour.featured_image)
    if (tour.images && tour.images.length > 0) return mediaUrl(tour.images[0].file)
    return "/placeholder.svg"
  }

  return (
    <section className="relative z-20 w-full">
      <div className="relative min-h-[570px] sm:min-h-[620px] lg:min-h-[650px]">
        {/* Background: the admin's hero picture, or the rotating slides */}
        <div className="absolute inset-0 overflow-hidden">
          {slides.map((slide, index) => (
            <img
              key={slide.image}
              src={slide.image}
              alt={slide.alt}
              aria-hidden={index !== currentSlide}
              className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${index === currentSlide ? "opacity-100" : "opacity-0"}`}
            />
          ))}
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,.55),rgba(0,0,0,.3)_47%,rgba(0,0,0,.55))]" />
        </div>

        {/* Content */}
        <div className="relative mx-auto flex min-h-[570px] max-w-5xl flex-col items-center justify-center px-5 pb-12 pt-5 text-center sm:min-h-[620px] lg:min-h-[650px]">
          <h1 className="max-w-3xl font-serif text-[2.9rem] font-semibold leading-[.98] tracking-[-.035em] text-white drop-shadow-sm sm:text-6xl lg:text-[4.65rem]">
            Rome is yours<br />to explore.
          </h1>

          <p className="mt-5 max-w-xl text-base font-normal leading-relaxed text-white/95 sm:text-xl">
            Book landmark tickets and guided tours with local experts.
          </p>

          {/* Search card */}
          <div className="mt-9 w-full max-w-3xl text-left" ref={wrapperRef}>
            <div className="relative rounded-xl bg-white p-2 shadow-[0_14px_34px_rgba(0,0,0,.25)] sm:p-2.5">
              <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:gap-0">
                {/* Experience */}
                <div className="flex min-w-0 flex-1 items-center gap-3 px-3 py-2.5 sm:px-4">
                  <Search className="h-5 w-5 shrink-0 text-gray-500" strokeWidth={1.8} />
                  <div className="min-w-0 flex-1">
                    <label htmlFor="hero-search" className="block text-[13px] font-bold leading-tight text-gray-900">
                      Experience
                    </label>
                    <input
                      id="hero-search"
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onFocus={() => {
                        if (suggestions.length > 0) setShowSuggestions(true)
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleSearch()
                      }}
                      placeholder="Search tours and landmarks"
                      className="w-full bg-transparent text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none"
                    />
                  </div>
                </div>

                <span aria-hidden="true" className="hidden h-11 w-px shrink-0 bg-gray-200 lg:block" />

                {/* Date */}
                <Popover open={dateOpen} onOpenChange={setDateOpen}>
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5533]/40 sm:px-4 lg:w-[210px]"
                    >
                      <CalendarDays className="h-5 w-5 shrink-0 text-gray-500" strokeWidth={1.8} />
                      <span className="min-w-0 flex-1">
                        <span className="block text-[13px] font-bold leading-tight text-gray-900">Date</span>
                        <span className="block truncate text-sm text-gray-500">
                          {date ? format(date, "EEE, d MMM yyyy") : "Choose a date"}
                        </span>
                      </span>
                      <ChevronDown className="h-4 w-4 shrink-0 text-gray-400" />
                    </button>
                  </PopoverTrigger>
                  <PopoverContent align="start" className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={date}
                      onSelect={(d) => {
                        setDate(d)
                        setDateOpen(false)
                      }}
                      disabled={{ before: new Date() }}
                      autoFocus
                    />
                    {date && (
                      <div className="border-t p-2">
                        <button
                          type="button"
                          onClick={() => {
                            setDate(undefined)
                            setDateOpen(false)
                          }}
                          className="w-full rounded-lg px-3 py-2 text-sm text-gray-600 transition-colors hover:bg-gray-50"
                        >
                          Clear date
                        </button>
                      </div>
                    )}
                  </PopoverContent>
                </Popover>

                <button
                  type="button"
                  onClick={handleSearch}
                  className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-[#ff5533] px-6 py-3.5 text-[15px] font-bold text-white shadow-sm transition-colors hover:bg-[#e84a2a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#ff5533] lg:w-auto"
                >
                  Find tours
                  <ArrowRight size={18} />
                </button>
              </div>

              {/* Suggestions Dropdown */}
              {showSuggestions && (isLoading || suggestions.length > 0) && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-xl overflow-hidden z-1000 max-h-[400px] overflow-y-auto">
                  <div className="p-2">
                    {isLoading ? (
                      <div className="flex items-center justify-center py-8">
                        <div className="flex flex-col items-center gap-3">
                          <div className="w-6 h-6 border-3 border-gray-200 border-t-[#ff5533] rounded-full animate-spin"></div>
                          <span className="text-sm text-gray-500">Searching...</span>
                        </div>
                      </div>
                    ) : suggestions.length > 0 ? (
                      <>
                        <h3 className="text-sm font-semibold text-gray-500 px-4 py-2">Suggestions</h3>
                        {suggestions.map((tour, index) => (
                          <div
                            key={tour.id}
                            onClick={() => handleSuggestionClick(tour.id)}
                            className={`flex items-center gap-4 p-3 hover:bg-gray-50 rounded-xl cursor-pointer transition-colors ${index !== suggestions.length - 1 ? "border-b-2 border-gray-100" : ""
                              }`}
                          >
                            <div className="w-12 h-12 rounded-lg overflow-hidden shrink-0">
                              <img
                                src={getImageSrc(tour) || "/placeholder.svg"}
                                alt={tour.title}
                                className="w-full h-full object-fixed"
                              />
                            </div>
                            <div className="flex flex-col items-start text-left">
                              <span className="font-medium text-gray-900">{tour.title}</span>
                              <span className="text-sm text-gray-500">
                                €{tour.price_adult}
                                {tour.duration ? ` • ${tour.duration}` : ""}
                              </span>
                            </div>
                          </div>
                        ))}
                      </>
                    ) : (
                      <div className="flex items-center justify-center py-8">
                        <div className="flex flex-col items-center gap-2">
                          <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                          </svg>
                          <span className="text-sm font-medium text-gray-600">No result found</span>
                          <span className="text-xs text-gray-500">Try a different search term</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
