"use client"

import { useEffect, useState, useRef, Suspense } from "react"
import { getTourPlans, TourPlan } from "@/services/tourService"
import TourCard from "@/components/tour-card"
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, X, Search, Loader2 } from "lucide-react"
import { format, isValid, parseISO } from "date-fns"
import { useSearchParams, useRouter } from "next/navigation"
import { API_BASE_URL } from "@/services/authService"
import { mediaUrl } from "@/lib/media"
import Navbar from "@/components/navbar"
import Footer from "@/components/footer"

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"

function ToursContent() {
    const [tours, setTours] = useState<TourPlan[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [total, setTotal] = useState(0)
    const [hasNext, setHasNext] = useState(false)
    const wrapperRef = useRef<HTMLDivElement>(null)
    // Search and filter states
    const searchParams = useSearchParams()
    const router = useRouter()
    const initialSearch = searchParams.get('search') || ""
    // Day picked in the homepage search (?date=yyyy-MM-dd); anything malformed is ignored.
    const dateParam = searchParams.get('date') || ""
    const dateFilter = /^\d{4}-\d{2}-\d{2}$/.test(dateParam) && isValid(parseISO(dateParam)) ? dateParam : ""
    const dateText = dateFilter ? format(parseISO(dateFilter), "EEE, d MMM yyyy") : ""
    const [searchQuery, setSearchQuery] = useState(initialSearch)
    const [suggestions, setSuggestions] = useState<any[]>([])
    const [showSuggestions, setShowSuggestions] = useState(false)
    const [isSearching, setIsSearching] = useState(false)

    const [durationFilter, setDurationFilter] = useState<string | null>(null)
    const [priceFilter, setPriceFilter] = useState<string | null>(null)

    // The page belongs to one set of filters: changing any of them starts again at page 1,
    // in the same render, so the old page number is never requested with the new filters.
    const filterKey = JSON.stringify([initialSearch, dateFilter, durationFilter, priceFilter])
    const [paging, setPaging] = useState({ key: filterKey, page: 1 })
    if (paging.key !== filterKey) setPaging({ key: filterKey, page: 1 })
    const page = paging.key === filterKey ? paging.page : 1

    const goToPage = (next: number) => {
        setPaging({ key: filterKey, page: next })
        window.scrollTo({ top: 0 })
    }

    useEffect(() => {
        let stale = false
        const fetchTours = async () => {
            try {
                setLoading(true)
                setError(null)

                const params: any = { page }
                if (initialSearch) params.search = initialSearch

                // Apply Duration Filter
                if (durationFilter === "0-3") {
                    params.duration_hours_min = 0;
                    params.duration_hours_max = 3;
                } else if (durationFilter === "3-6") {
                    params.duration_hours_min = 3;
                    params.duration_hours_max = 6;
                } else if (durationFilter === "6+") {
                    params.duration_hours_min = 6;
                }

                // Apply Price Filter
                if (priceFilter === "500") {
                    params.price_adult_min = 500;
                    params.price_adult_max = 500;
                } else if (priceFilter === "1000") {
                    params.price_adult_min = 1000;
                    params.price_adult_max = 1000;
                } else if (priceFilter === "1500+") {
                    params.price_adult_min = 1500;
                }

                if (dateFilter) params.date = dateFilter

                const response = await getTourPlans(params)
                if (!stale) {
                    setTours(response.results)
                    setTotal(response.count)
                    setHasNext(!!response.next)
                }
            } catch (err) {
                if (!stale) setError("Failed to load tours")
                console.error(err)
            } finally {
                if (!stale) setLoading(false)
            }
        }

        fetchTours()
        return () => { stale = true }
    }, [page, durationFilter, priceFilter, initialSearch, dateFilter])

    // Sync search query state with URL parameter
    useEffect(() => {
        setSearchQuery(initialSearch)
    }, [initialSearch])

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

    const handleDurationChange = (value: string) => {
        setDurationFilter(value === durationFilter ? null : value)
    }

    const clearDurationFilter = (e: React.MouseEvent) => {
        e.stopPropagation()
        setDurationFilter(null)
    }

    const handlePriceChange = (value: string) => {
        setPriceFilter(value === priceFilter ? null : value)
    }

    const clearPriceFilter = (e: React.MouseEvent) => {
        e.stopPropagation()
        setPriceFilter(null)
    }

    const openListing = (search: string, date: string) => {
        const params = new URLSearchParams()
        if (search) params.set("search", search)
        if (date) params.set("date", date)
        const query = params.toString()
        router.push(query ? `/tour?${query}` : "/tour")
    }

    const handleSearch = () => {
        openListing(searchQuery.trim(), dateFilter)
        setShowSuggestions(false)
    }

    const handleReset = () => {
        setSearchQuery("")
        router.push('/tour')
        setShowSuggestions(false)
    }

    // Sugesstions logic (reused from hero-carousel)
    useEffect(() => {
        const delayDebounceFn = setTimeout(async () => {
            if (searchQuery.trim().length > 0
                //&& searchQuery !== initialSearch
            ) {
                setIsSearching(true)
                try {
                    const response = await fetch(
                        `${API_BASE_URL}/tour/plan/?search=${encodeURIComponent(searchQuery)}`
                    )
                    if (response.ok) {
                        const data = await response.json()
                        setSuggestions(data.results || data || [])
                        setShowSuggestions(true)
                    }
                } catch (error) {
                    console.error("Error fetching suggestions:", error)
                } finally {
                    setIsSearching(false)
                }
            } else {
                setSuggestions([])
                setShowSuggestions(false)
            }
        }, 500)
        return () => clearTimeout(delayDebounceFn)
    }, [searchQuery, initialSearch])

    return (
        <div className="min-h-screen bg-gray-50 pb-12">
            <Navbar />
            {/* Header Section */}

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 py-5 md:py-8 border-b border-gray-100 mb-8">
                    <div>
                        <h1 className="text-2xl font-semibold text-[#051036] mb-3">
                            {initialSearch ? "Search Result" : "Available Tours in Italy"}
                        </h1>
                        {!initialSearch && (
                            <p className="text-gray-600 text-lg">
                                Choose your next adventure and book instantly.
                            </p>
                        )}
                    </div>

                    {/* Search field on the right */}
                    <div className="w-full max-w-md relative" ref={wrapperRef}>
                        <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden p-1">
                            <div className="grid grid-cols-[auto_1fr_auto] items-center">
                                <button
                                    onClick={handleReset}
                                    className="px-4 py-2 text-sm font-medium text-gray-500 hover:text-gray-700 hover:bg-[#ff5533]/50 rounded-lg transition-colors cursor-pointer"
                                >
                                    Reset
                                </button>
                                <div className="flex items-center gap-3 px-4 py-2">
                                    <Search className="w-5 h-5 text-muted-foreground shrink-0" />
                                    <input
                                        type="text"
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        onFocus={() => {
                                            if (suggestions.length > 0) setShowSuggestions(true)
                                        }}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') handleSearch()
                                        }}
                                        placeholder="Search tours..."
                                        className="w-full bg-transparent text-foreground placeholder:text-muted-foreground focus:outline-none text-sm"
                                    />
                                </div>

                                <button
                                    onClick={handleSearch}
                                    className="bg-[#ff5533] hover:bg-[#ff5533]/90 text-white font-semibold px-6 py-2 transition rounded-lg flex items-center justify-center gap-2 text-sm cursor-pointer"
                                >
                                    <span>Search</span>
                                </button>
                            </div>
                        </div>

                        {/* Suggestions Dropdown */}
                        {showSuggestions && (isSearching || suggestions.length > 0) && (
                            <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden z-[110] max-h-[300px] overflow-y-auto">
                                {isSearching ? (
                                    <div className="flex items-center justify-center py-6">
                                        <Loader2 className="w-6 h-6 animate-spin text-orange-500" />
                                    </div>
                                ) : suggestions.length === 0 ? (
                                    <div className="flex items-center justify-center py-6">
                                        <span className="text-sm font-medium text-gray-600">No result found</span>
                                        <span className="text-xs text-gray-500">Try a different search term</span>
                                    </div>
                                ) : (
                                    <div className="p-2">
                                        <h3 className="text-sm font-semibold text-gray-500 px-4 py-2">Suggestions</h3>
                                        {suggestions.map((tour) => (
                                            <div
                                                key={tour.id}
                                                onClick={() => {
                                                    router.push(`/tour/${tour.id}`)
                                                    setShowSuggestions(false)
                                                }}
                                                className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded-lg cursor-pointer transition-colors"
                                            >
                                                <div className="w-10 h-10 rounded overflow-hidden shrink-0">
                                                    <img
                                                        src={mediaUrl(tour.featured_image || (tour.images && tour.images[0]?.file)) || "/placeholder.svg"}
                                                        alt={tour.title}
                                                        className="w-full h-full object-cover"
                                                    />
                                                </div>
                                                <div className="flex flex-col overflow-hidden">
                                                    <span className="font-medium text-sm text-gray-900">{tour.title}</span>
                                                    <span className="text-xs text-gray-500">€{tour.price_adult}</span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
                {/* Filters */}
                <div className="flex flex-wrap gap-4 mb-8">
                    {dateFilter && (
                        <div className="flex h-9 items-center gap-2 rounded-full border border-orange-500 bg-orange-50 px-3 text-xs font-medium text-orange-600">
                            <CalendarDays size={14} />
                            {dateText}
                            <button
                                type="button"
                                onClick={() => openListing(initialSearch, "")}
                                aria-label="Clear date"
                                className="rounded-full p-0.5 hover:bg-orange-200 cursor-pointer"
                            >
                                <X size={14} />
                            </button>
                        </div>
                    )}
                    <Select
                        value={durationFilter || ""}
                        onValueChange={handleDurationChange}
                    >
                        <SelectTrigger className={`w-fit rounded-full text-xs font-medium border shadow-none ${durationFilter ? 'bg-orange-50 border-orange-500 text-orange-600 [&>svg:last-child]:hidden' : 'bg-white border-gray-200 text-gray-700 hover:border-gray-300'}`}>
                            <div className="flex items-center gap-2 mr-1">
                                <SelectValue placeholder="Any Duration" />
                            </div>
                            {durationFilter && (
                                <div
                                    onClick={(e) => {
                                        e.stopPropagation()
                                        e.preventDefault()
                                        clearDurationFilter(e)
                                    }}
                                    className="hover:bg-orange-200 rounded-full p-0.5 cursor-pointer pointer-events-auto z-10"
                                >
                                    <X size={14} />
                                </div>
                            )}
                        </SelectTrigger>
                        <SelectContent className="bg-white">
                            <SelectItem className="cursor-pointer hover:bg-gray-50" value="0-3">Up to 3 hours</SelectItem>
                            <SelectItem className="cursor-pointer hover:bg-gray-50" value="3-6">3-6 hours</SelectItem>
                            <SelectItem className="cursor-pointer hover:bg-gray-50" value="6+">6+ hours</SelectItem>
                        </SelectContent>
                    </Select>

                    <Select
                        value={priceFilter || ""}
                        onValueChange={handlePriceChange}
                    >
                        <SelectTrigger className={`w-fit rounded-full text-xs font-medium border shadow-none ${priceFilter ? 'bg-orange-50 border-orange-500 text-orange-600 [&>svg:last-child]:hidden' : 'bg-white border-gray-200 text-gray-700 hover:border-gray-300'}`}>
                            <div className="flex items-center gap-2 mr-1">
                                <SelectValue placeholder="Any Price" />
                            </div>
                            {priceFilter && (
                                <div
                                    onClick={(e) => {
                                        e.stopPropagation()
                                        e.preventDefault()
                                        clearPriceFilter(e)
                                    }}
                                    className="hover:bg-orange-200 rounded-full p-0.5 cursor-pointer pointer-events-auto z-10"
                                >
                                    <X size={14} />
                                </div>
                            )}
                        </SelectTrigger>
                        <SelectContent className="bg-white">
                            <SelectItem className="cursor-pointer hover:bg-gray-50" value="500">$500</SelectItem>
                            <SelectItem className="cursor-pointer hover:bg-gray-50" value="1000">$1000</SelectItem>
                            <SelectItem className="cursor-pointer hover:bg-gray-50" value="1500+">$1500+</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                {/* Tour Grid */}
                {loading ? (
                    <div className="flex justify-center items-center h-64">
                        <div className="animate-spin rounded-full h-12 w-12 text-orange-500 border-b-2 border-orange-500"></div>
                    </div>
                ) : error ? (
                    <div className="text-center py-12">
                        <p className="text-red-500 font-medium">{error}</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 pb-12">
                        {tours.map((tour) => (
                            <TourCard key={tour.id} tour={tour} />
                        ))}
                    </div>
                )}

                {/* Pages */}
                {!loading && !error && (page > 1 || hasNext) && (
                    <nav aria-label="Pages" className="flex flex-wrap items-center justify-center gap-4 pb-12">
                        <button
                            type="button"
                            onClick={() => goToPage(page - 1)}
                            disabled={page === 1}
                            className="flex items-center gap-1 rounded-full border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <ChevronLeft size={16} /> Previous
                        </button>
                        <span className="text-sm text-gray-600">Page {page} · {total} tours</span>
                        <button
                            type="button"
                            onClick={() => goToPage(page + 1)}
                            disabled={!hasNext}
                            className="flex items-center gap-1 rounded-full border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            Next <ChevronRight size={16} />
                        </button>
                    </nav>
                )}

                {/* Empty State */}
                {!loading && !error && tours.length === 0 && (
                    <div className="text-center py-12">
                        {dateFilter ? (
                            <p className="text-gray-500 text-xl">No tours available on {dateText}. Try another date.</p>
                        ) : (
                            <p className="text-gray-500 text-[70px]">No tours found.</p>
                        )}
                    </div>
                )}
            </div>
            <Footer />
        </div>
    )
}

export default function ToursPage() {
    return (
        <Suspense fallback={
            <div className="min-h-screen bg-gray-50">
                <Navbar />
                <div className="flex justify-center items-center h-64">
                    <Loader2 className="animate-spin text-orange-500" size={40} />
                </div>
            </div>
        }>
            <ToursContent />
        </Suspense>
    )
}
