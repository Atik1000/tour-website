"use client"

import { useEffect, useState, useRef } from "react"
import Link from "next/link"
import Navbar from "@/components/navbar"
import Footer from "@/components/footer"
import {
    getCart,
    getTourById,
    getTourDates,
    getTourTimeSlots,
    updateCartItem,
    getCartItem,
    deleteCartItem,
    CartItem,
    TourPlan,
    TourDate,
    TourTimeSlot,
    AddToCartPayload
} from "@/services/tourService"
import { getTravelerLimits, clampTravelerCounts, type TravelerKey } from "@/lib/travelers"
import { TicketsLeft } from "@/components/tickets-left"
import { mediaUrl } from "@/lib/media"
import {
    getStoredCartIds,
    releaseCartItems,
    splitExpiredCartItems,
    cartItemExpiresAt,
    formatCountdown
} from "@/lib/cart"
import { useAppDispatch } from "@/lib/hooks"
import { fetchCartCount } from "@/lib/features/cart/cartSlice"
import { isLoggedIn } from "@/services/authService"
import { LoginModal } from "@/components/auth/LoginModal"
import { RegisterModal } from "@/components/auth/RegisterModal"
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
    Loader2,
    Trash2,
    Edit2,
    ShieldCheck,
    CreditCard,
    Headphones,
    Check,
    ChevronLeft,
    Minus,
    Plus,
    Calendar as CalendarIcon,
    ChevronRight,
    X,
    CheckCircle2,
    AlertCircle,
    Clock
} from "lucide-react"
import { useRouter } from "next/navigation"

// --- Components Copied from tour-detail-page/tour-availability-page ---

function DatePicker({
    isOpen,
    onClose,
    tourId,
    onDateSelect
}: {
    isOpen: boolean
    onClose: () => void
    tourId: number
    onDateSelect: (date: TourDate) => void
}) {
    const [currentDate, setCurrentDate] = useState(() => { const now = new Date(); return new Date(now.getFullYear(), now.getMonth(), 1) })
    const [availableDates, setAvailableDates] = useState<TourDate[]>([])
    const [loading, setLoading] = useState(false)

    useEffect(() => {
        if (isOpen && tourId) {
            const fetchDates = async () => {
                try {
                    setLoading(true)
                    const data = await getTourDates(tourId)
                    // Store available dates objects
                    setAvailableDates(data.results)
                } catch (error) {
                    console.error("Failed to fetch tour dates", error)
                } finally {
                    setLoading(false)
                }
            }
            fetchDates()
        }
    }, [isOpen, tourId])

    const getDaysInMonth = (date: Date) => {
        return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()
    }

    const getFirstDayOfMonth = (date: Date) => {
        return new Date(date.getFullYear(), date.getMonth(), 1).getDay()
    }

    const renderCalendar = (date: Date) => {
        const daysInMonth = getDaysInMonth(date)
        const firstDay = getFirstDayOfMonth(date)
        const days = []
        const monthName = date.toLocaleString("default", { month: "long", year: "numeric" })

        for (let i = 0; i < firstDay; i++) {
            days.push(<div key={`empty-i}`} className="text-center py-2"></div>)
        }

        for (let day = 1; day <= daysInMonth; day++) {
            // Construct date string YYYY-MM-DD manually to match API format
            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const dayStr = String(day).padStart(2, '0');
            const dateString = `${year}-${month}-${dayStr}`;

            const isAvailable = availableDates.some(d => d.date === dateString);

            days.push(
                <div
                    key={day}
                    className={`text-center py-2 text-sm font-medium rounded 
                    ${isAvailable
                            ? "cursor-pointer text-gray-900 hover:bg-blue-50 font-semibold"
                            : "text-gray-300 cursor-not-allowed pointer-events-none"}`}
                    onClick={() => {
                        if (isAvailable) {
                            const selected = availableDates.find(d => d.date === dateString)
                            if (selected) onDateSelect(selected)
                        }
                    }}
                >
                    {day}
                </div>
            )
        }

        return { monthName, days }
    }

    const currentMonth = renderCalendar(currentDate)
    const nextMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1)
    const nextMonthData = renderCalendar(nextMonth)

    const today = new Date()
    const isAtCurrentMonth = currentDate.getFullYear() === today.getFullYear() && currentDate.getMonth() === today.getMonth()

    // Always open on the current month
    useEffect(() => {
        if (isOpen) {
            const now = new Date()
            setCurrentDate(new Date(now.getFullYear(), now.getMonth(), 1))
        }
    }, [isOpen])

    const handlePrevMonth = () => {
        if (isAtCurrentMonth) return
        setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1))
    }

    const handleNextMonth = () => {
        setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1))
    }

    if (!isOpen) return null

    return (
        <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 bg-white border border-gray-300 rounded-lg shadow-lg p-6 z-10 w-[700px]">
            <div className="flex justify-between items-start">
                {/* Left Arrow */}
                <button onClick={handlePrevMonth} disabled={isAtCurrentMonth} className="p-2 hover:bg-gray-100 rounded mt-1 disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent">
                    <ChevronLeft size={20} className="text-gray-600" />
                </button>

                {/* Months Container */}
                <div className="flex gap-8 flex-1 justify-center">
                    {/* Current Month */}
                    <div className="w-64">
                        <h3 className="text-center font-semibold text-gray-900 text-base mb-4">{currentMonth.monthName}</h3>

                        <div className="grid grid-cols-7 gap-1 mb-2">
                            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
                                <div key={day} className="text-center text-xs font-semibold text-gray-500 py-2">
                                    {day}
                                </div>
                            ))}
                            {currentMonth.days}
                        </div>
                    </div>

                    {/* Next Month */}
                    <div className="w-64">
                        <h3 className="text-center font-semibold text-gray-900 text-base mb-4">{nextMonthData.monthName}</h3>

                        <div className="grid grid-cols-7 gap-1 mb-2">
                            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
                                <div key={`next-${day}`} className="text-center text-xs font-semibold text-gray-500 py-2">
                                    {day}
                                </div>
                            ))}
                            {nextMonthData.days}
                        </div>
                    </div>
                </div>

                {/* Right Arrow */}
                <button onClick={handleNextMonth} className="p-2 hover:bg-gray-100 rounded mt-1">
                    <ChevronRight size={20} className="text-gray-600" />
                </button>
            </div>

        </div>
    )
}

function TravelerCounter({
    isOpen,
    onClose,
    tour,
    timeSlot,
    reserved,
    counts,
    onUpdateCount
}: {
    isOpen: boolean
    onClose: () => void
    tour: TourPlan
    timeSlot?: TourTimeSlot | null
    reserved?: Partial<Record<TravelerKey, number>>
    counts: any
    onUpdateCount: (key: string, delta: number, max: number) => void
}) {
    if (!isOpen) return null

    const limits = getTravelerLimits(tour, timeSlot, reserved)

    return (
        <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-gray-300 rounded-lg shadow-lg p-4 z-100 w-[350px]">

            {/* Adult */}
            {limits.adults.show && (
                <div className="mb-4">
                    <label className="block text-sm font-semibold text-gray-900 mb-2">
                        Adult <span className="text-gray-600 font-normal text-xs">(Age {tour.adult_age_min}-{tour.adult_age_max})</span><TicketsLeft available={limits.adults.available} />
                    </label>
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => onUpdateCount('adults', -1, limits.adults.max)}
                            className="p-2 hover:bg-gray-100 rounded-full border border-gray-300"
                        >
                            <Minus size={16} className="text-gray-600" />
                        </button>
                        <span className="text-lg font-semibold text-gray-900 w-6 text-center">{counts.adults}</span>
                        <button
                            onClick={() => onUpdateCount('adults', 1, limits.adults.max)}
                            className="p-2 hover:bg-gray-100 rounded-full border border-gray-300"
                        >
                            <Plus size={16} className="text-gray-600" />
                        </button>
                    </div>
                </div>
            )}

            {/* Child */}
            {limits.children.show && (
                <div className="mb-4">
                    <label className="block text-sm font-semibold text-gray-900 mb-2">
                        Child <span className="text-gray-600 font-normal text-xs">(Age {tour.child_age_min}-{tour.child_age_max})</span><TicketsLeft available={limits.children.available} />
                    </label>
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => onUpdateCount('children', -1, limits.children.max)}
                            className="p-2 hover:bg-gray-100 rounded-full border border-gray-300"
                        >
                            <Minus size={16} className="text-gray-600" />
                        </button>
                        <span className="text-lg font-semibold text-gray-900 w-6 text-center">{counts.children}</span>
                        <button
                            onClick={() => onUpdateCount('children', 1, limits.children.max)}
                            className="p-2 hover:bg-gray-100 rounded-full border border-gray-300"
                        >
                            <Plus size={16} className="text-gray-600" />
                        </button>
                    </div>
                </div>
            )}

            {/* Infant */}
            {limits.infants.show && (
                <div className="mb-4">
                    <label className="block text-sm font-semibold text-gray-900 mb-2">
                        Infant <span className="text-gray-600 font-normal text-xs">(Age {tour.infant_age_min}-{tour.infant_age_max})</span><TicketsLeft available={limits.infants.available} />
                    </label>
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => onUpdateCount('infants', -1, limits.infants.max)}
                            className="p-2 hover:bg-gray-100 rounded-full border border-gray-300"
                        >
                            <Minus size={16} className="text-gray-600" />
                        </button>
                        <span className="text-lg font-semibold text-gray-900 w-6 text-center">{counts.infants}</span>
                        <button
                            onClick={() => onUpdateCount('infants', 1, limits.infants.max)}
                            className="p-2 hover:bg-gray-100 rounded-full border border-gray-300"
                        >
                            <Plus size={16} className="text-gray-600" />
                        </button>
                    </div>
                </div>
            )}

            {/* Youth */}
            {limits.youths.show && (
                <div className="mb-4">
                    <label className="block text-sm font-semibold text-gray-900 mb-2">
                        Youth <span className="text-gray-600 font-normal text-xs">(Age {(tour as any).youth_age_min}-{(tour as any).youth_age_max})</span><TicketsLeft available={limits.youths.available} />
                    </label>
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => onUpdateCount('youths', -1, limits.youths.max)}
                            className="p-2 hover:bg-gray-100 rounded-full border border-gray-300"
                        >
                            <Minus size={16} className="text-gray-600" />
                        </button>
                        <span className="text-lg font-semibold text-gray-900 w-6 text-center">{counts.youths}</span>
                        <button
                            onClick={() => onUpdateCount('youths', 1, limits.youths.max)}
                            className="p-2 hover:bg-gray-100 rounded-full border border-gray-300"
                        >
                            <Plus size={16} className="text-gray-600" />
                        </button>
                    </div>
                </div>
            )}


        </div>
    )
}

// --- End Copied Components ---

interface EnhancedCartItem extends CartItem {
    tour?: TourPlan
    dateString?: string
    timeString?: string
    formattedPrice?: string
}

export default function CartPage() {
    const router = useRouter()
    const dispatch = useAppDispatch()
    const [cartItems, setCartItems] = useState<EnhancedCartItem[]>([])
    const [loading, setLoading] = useState(true)
    const [subtotal, setSubtotal] = useState(0)
    const [isUpdating, setIsUpdating] = useState(false)

    // Edit State
    const [editingItemId, setEditingItemId] = useState<number | null>(null)
    const [loadingEditItemId, setLoadingEditItemId] = useState<number | null>(null)
    const [editCounts, setEditCounts] = useState({
        adults: 0,
        children: 0,
        infants: 0,
        youths: 0
    })
    const [editSelectedDate, setEditSelectedDate] = useState<TourDate | null>(null)
    const [editSelectedTimeSlot, setEditSelectedTimeSlot] = useState<TourTimeSlot | null>(null)
    const [editTimeSlots, setEditTimeSlots] = useState<TourTimeSlot[]>([])
    const [isEditTravelerPickerOpen, setIsEditTravelerPickerOpen] = useState(false)
    const [isEditDatePickerOpen, setIsEditDatePickerOpen] = useState(false)
    const [editShowBookingButtons, setEditShowBookingButtons] = useState(true) // Default true for edit since we want to show times? Or logic applies?

    const [isLoginOpen, setIsLoginOpen] = useState(false)
    const [isRegisterOpen, setIsRegisterOpen] = useState(false)

    const travelerPickerRefSidebar = useRef<HTMLDivElement>(null)
    const sidebarDatePickerRef = useRef<HTMLDivElement>(null)

    // Delete Modal State
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
    const [itemToDeleteId, setItemToDeleteId] = useState<number | null>(null)
    const [isDeleting, setIsDeleting] = useState(false)

    // Message Modal State
    const [messageModalOpen, setMessageModalOpen] = useState(false)
    const [messageModalTitle, setMessageModalTitle] = useState("")
    const [messageModalContent, setMessageModalContent] = useState("")

    const showMessage = (title: string, content: string) => {
        setMessageModalTitle(title)
        setMessageModalContent(content)
        setMessageModalOpen(true)
    }

    // Cart hold countdown
    const [now, setNow] = useState(() => Date.now())
    const [showReleasedNotice, setShowReleasedNotice] = useState(false)
    const releasingIdsRef = useRef<Set<number>>(new Set())

    useEffect(() => {
        loadCart()
    }, [])

    useEffect(() => {
        const timer = setInterval(() => setNow(Date.now()), 1000)
        return () => clearInterval(timer)
    }, [])

    // Release items whose 30-minute hold has run out
    useEffect(() => {
        const expiredIds = cartItems
            .filter(item => cartItemExpiresAt(item) <= now && !releasingIdsRef.current.has(item.id))
            .map(item => item.id)
        if (expiredIds.length === 0) return

        expiredIds.forEach(id => releasingIdsRef.current.add(id))
        if (expiredIds.includes(editingItemId as number)) handleCancelEdit()
        const remaining = cartItems.filter(item => !expiredIds.includes(item.id))
        setCartItems(remaining)
        setSubtotal(remaining.reduce((acc, item) => acc + parseFloat(item.item_price), 0))
        setShowReleasedNotice(true)
        releaseCartItems(expiredIds).finally(() => dispatch(fetchCartCount()))
    }, [now, cartItems])

    // Tickets the item being edited already holds in its own slot
    const editingItem = cartItems.find(item => item.id === editingItemId)
    const editReserved = editingItem && editSelectedTimeSlot?.id === editingItem.time_slot
        ? { adults: editingItem.num_adults, children: editingItem.num_children, infants: editingItem.num_infants, youths: editingItem.num_youth }
        : undefined

    // Keep edited traveler counts within the per-category and slot limits
    useEffect(() => {
        if (editingItem?.tour && loadingEditItemId === null) {
            setEditCounts((prev) => clampTravelerCounts(prev, getTravelerLimits(editingItem.tour!, editSelectedTimeSlot, editReserved)))
        }
    }, [editingItemId, editSelectedTimeSlot, loadingEditItemId])

    // Click outside for edit popovers
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            const target = event.target as Node
            if (travelerPickerRefSidebar.current && !travelerPickerRefSidebar.current.contains(target)) {
                setIsEditTravelerPickerOpen(false)
            }
            if (sidebarDatePickerRef.current && !sidebarDatePickerRef.current.contains(target)) {
                setIsEditDatePickerOpen(false)
            }
        }
        document.addEventListener("mousedown", handleClickOutside)
        return () => document.removeEventListener("mousedown", handleClickOutside)
    }, [])

    const loadCart = async () => {
        try {
            setLoading(true)
            const ids = getStoredCartIds()
            if (ids.length === 0) {
                setCartItems([])
                setLoading(false)
                return
            }

            const cartResponse = await getCart(ids)

            // Forget items the backend already released and release any past their hold
            const { live, missing, expired } = splitExpiredCartItems(ids, cartResponse)
            if (missing.length > 0 || expired.length > 0) {
                setShowReleasedNotice(true)
                await releaseCartItems([...missing, ...expired])
                dispatch(fetchCartCount())
            }

            // Enrich items with tour details
            const enrichedItems = await Promise.all(live.map(async (item) => {
                try {
                    // Fetch Tour Details
                    const tour = await getTourById(item.tour_plan)

                    // Resolve Date and Time
                    let dateStr = ""
                    let timeStr = ""

                    const dates = await getTourDates(tour.id)
                    let foundDate = null
                    let foundSlot = null

                    for (const d of dates.results) {
                        const slots = await getTourTimeSlots(d.id)
                        const match = slots.results.find(s => s.id === item.time_slot)
                        if (match) {
                            foundSlot = match
                            foundDate = d
                            break
                        }
                    }

                    if (foundDate && foundSlot) {
                        const dateObj = new Date(foundDate.date)
                        dateStr = dateObj.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
                        const [hours, minutes] = foundSlot.start_time.split(':')
                        const h = parseInt(hours, 10)
                        const ampm = h >= 12 ? 'PM' : 'AM'
                        const h12 = h % 12 || 12
                        timeStr = `${h12}:${minutes} ${ampm}`
                    }

                    return {
                        ...item,
                        tour,
                        dateString: dateStr,
                        timeString: timeStr,
                        formattedPrice: item.item_price
                    }
                } catch (err) {
                    console.error("Failed to enrich item", item.id, err)
                    return item
                }
            }))

            setCartItems(enrichedItems)
            const total = enrichedItems.reduce((acc, item) => acc + parseFloat(item.item_price), 0)
            setSubtotal(total)

        } catch (error) {
            console.error("Failed to load cart", error)
        } finally {
            setLoading(false)
        }
    }

    const handleEditClick = async (item: EnhancedCartItem) => {
        setEditingItemId(item.id)
        setLoadingEditItemId(item.id)

        // Fetch fresh data for edit
        try {
            const freshItem = await getCartItem(item.id)

            setEditCounts({
                adults: freshItem.num_adults,
                children: freshItem.num_children,
                infants: freshItem.num_infants,
                youths: freshItem.num_youth
            })

            // We need to resolve the Date object and TimeSlot object for the picker
            // We can reuse the logic from loadCart or just do it freshly here
            if (item.tour) {
                const dates = await getTourDates(item.tour.id)
                let foundDate = null
                let foundSlot = null

                for (const d of dates.results) {
                    const slots = await getTourTimeSlots(d.id)
                    const match = slots.results.find(s => s.id === freshItem.time_slot)
                    if (match) {
                        foundSlot = match
                        foundDate = d
                        setEditTimeSlots(slots.results) // Set available slots for that date
                        break
                    }
                }
                setEditSelectedDate(foundDate)
                // A time that has since been marked sold out must be replaced by another one
                setEditSelectedTimeSlot(foundSlot?.sold_out ? null : foundSlot)
            }

            // Allow showing booking buttons (time slots) immediately since we have data
            setEditShowBookingButtons(true)

        } catch (error) {
            console.error("Failed to fetch fresh item for edit", error)
            // Fallback to current item data if fetch fails?
        } finally {
            setLoadingEditItemId(null)
        }
    }

    const handleEditDateSelect = async (date: TourDate) => {
        setEditSelectedDate(date)
        setEditSelectedTimeSlot(null) // Reset time slot
        try {
            const data = await getTourTimeSlots(date.id)
            setEditTimeSlots(data.results)
        } catch (error) {
            console.error("Failed to fetch time slots", error)
        }
        setIsEditDatePickerOpen(false)
        // Ensure buttons/slots are visible
        setEditShowBookingButtons(true)
    }

    const handleCancelEdit = () => {
        setEditingItemId(null)
        setEditCounts({ adults: 0, children: 0, infants: 0, youths: 0 })
        setEditSelectedDate(null)
        setEditSelectedTimeSlot(null)
        setEditTimeSlots([])
    }

    const handleUpdateItem = async (itemId: number, tourId: number) => {
        if (!editSelectedDate || !editSelectedTimeSlot) {
            showMessage("Missing Selection", "Please select date and time")
            return
        }
        if (editSelectedTimeSlot.sold_out) {
            showMessage("Sold out", "This time is sold out. Please choose another time.")
            return
        }

        try {
            setIsUpdating(true)
            const payload: Partial<AddToCartPayload> = {
                num_adults: editCounts.adults,
                num_children: editCounts.children,
                num_infants: editCounts.infants,
                num_youth: editCounts.youths,
                num_student_eu: 0,
                tour_plan: tourId,
                time_slot: editSelectedTimeSlot.id
            }

            await updateCartItem(itemId, payload)
            showMessage("Success", "Cart item updated!")
            handleCancelEdit()
            loadCart() // Reload to refresh view
        } catch (error: any) {
            console.error("Update failed", error)
            showMessage("Error", error.message || "Failed to update item")
        } finally {
            setIsUpdating(false)
        }
    }

    const handleDelete = (idToRemove: number) => {
        setItemToDeleteId(idToRemove)
        setIsDeleteModalOpen(true)
    }

    const confirmDelete = async () => {
        if (!itemToDeleteId) return

        try {
            setIsDeleting(true)
            await deleteCartItem(itemToDeleteId)

            // Update local storage
            const cartIdsStr = localStorage.getItem('cartItemId')
            if (cartIdsStr) {
                const ids = cartIdsStr.split(',').filter(id => parseInt(id.trim()) !== itemToDeleteId)
                if (ids.length > 0) {
                    localStorage.setItem('cartItemId', ids.join(','))
                } else {
                    localStorage.removeItem('cartItemId')
                }
            }

            // Reload cart
            loadCart()

            // Close modal
            setIsDeleteModalOpen(false)
            setItemToDeleteId(null)

        } catch (error) {
            console.error("Failed to delete item", error)
            showMessage("Error", "Failed to delete item")
        } finally {
            setIsDeleting(false)
        }
    }

    const handleUpdateCount = (key: string, delta: number, max: number) => {
        setEditCounts((prev: any) => ({
            ...prev,
            [key]: Math.max(0, Math.min(prev[key] + delta, max))
        }))
    }

    const getTravelerSummary = () => {
        const parts = []
        if (editCounts.adults > 0) parts.push(`Adult x ${editCounts.adults}`)
        if (editCounts.children > 0) parts.push(`Child x ${editCounts.children}`)
        if (editCounts.infants > 0) parts.push(`Infant x ${editCounts.infants}`)
        if (editCounts.youths > 0) parts.push(`Youth x ${editCounts.youths}`)
        return parts.join(", ") || "Select travelers"
    }

    if (loading) {
        return (
            <div className="min-h-screen flex flex-col bg-gray-50">
                <Navbar />
                <div className="flex justify-center items-center h-[70vh]">
                    <Loader2 className="animate-spin text-orange-600" size={40} />
                </div>
                <Footer />
            </div>
        )
    }

    return (
        <div className="min-h-screen flex flex-col bg-gray-50">
            <Navbar />

            <main className="flex-grow max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
                <h1 className="text-2xl font-semibold text-[#051036] mb-8">Your Cart</h1>

                {showReleasedNotice && (
                    <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-sm text-amber-800 flex gap-3 items-start mb-6">
                        <Clock size={18} className="flex-shrink-0 mt-0.5" />
                        <span className="flex-grow">Some items were held for more than 30 minutes, so they were removed from your cart and their tickets released. You can add them again if they are still available.</span>
                        <button onClick={() => setShowReleasedNotice(false)} className="text-amber-700 hover:text-amber-900" aria-label="Dismiss">
                            <X size={18} />
                        </button>
                    </div>
                )}

                {cartItems.length === 0 ? (
                    <div className="bg-white rounded-lg shadow-sm p-8 text-center">
                        <p className="text-gray-600 text-lg">Your cart is currently empty.</p>
                        <a href="/tour" className="text-blue-600 hover:underline mt-4 inline-block">Browse tours</a>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        {/* Cart Items List */}
                        <div className="lg:col-span-2 space-y-6">
                            {cartItems.map((item) => (
                                <div key={item.id}>
                                    <div className="bg-white border border-gray-200 rounded-xl p-4 sm:p-6 flex flex-col sm:flex-row gap-6">
                                        {/* Image */}
                                        <div className="w-full sm:w-32 h-32 flex-shrink-0 bg-gray-200 rounded-lg overflow-hidden">
                                            {item.tour?.images && item.tour.images.length > 0 ? (
                                                <img
                                                    src={mediaUrl(item.tour.images[0].file)}
                                                    alt={item.tour.title}
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center text-gray-400">
                                                    No Img
                                                </div>
                                            )}
                                        </div>

                                        {/* Content */}
                                        <div className="flex-grow">
                                            <div className="flex justify-between items-start mb-2">
                                                <h3 className="text-lg font-semibold text-[#051036] line-clamp-2">
                                                    {item.tour?.title || "Tour Title"}
                                                </h3>
                                            </div>

                                            {/* Date/Time (View Mode) */}
                                            {editingItemId !== item.id && (
                                                <>
                                                    <div className="flex items-center gap-2 text-sm text-[#051036] font-medium mb-1">
                                                        <span>{item.dateString ? `${item.dateString} • ${item.timeString}` : "Date & Time not available"}</span>
                                                    </div>

                                                    <div className="flex items-center gap-2 text-sm text-gray-600 mb-2">
                                                        <span>
                                                            {[
                                                                item.num_adults > 0 ? `${item.num_adults} adult${item.num_adults > 1 ? 's' : ''}` : '',
                                                                item.num_children > 0 ? `${item.num_children} child${item.num_children > 1 ? 'ren' : ''}` : '',
                                                                item.num_infants > 0 ? `${item.num_infants} infant${item.num_infants > 1 ? 's' : ''}` : ''
                                                            ].filter(Boolean).join(', ')}
                                                        </span>
                                                    </div>
                                                </>
                                            )}

                                            {/* Free Cancellation */}
                                            {item.tour?.free_cancellation !== false && (
                                                <div className="flex items-center gap-2 text-sm text-teal-700 font-medium mb-2">
                                                    <Check size={16} className="stroke-2" />
                                                    <span>Free cancellation within 24 hours</span>
                                                </div>
                                            )}

                                            {/* Cart hold countdown */}
                                            <div className={`flex items-center gap-2 text-sm font-medium mb-4 ${cartItemExpiresAt(item) - now < 5 * 60 * 1000 ? "text-red-600" : "text-orange-600"}`}>
                                                <Clock size={16} />
                                                <span>Reserved for {formatCountdown(cartItemExpiresAt(item) - now)}</span>
                                            </div>

                                            {/* EDIT FORM (Show if editing) */}
                                            {editingItemId === item.id && item.tour && (
                                                <div className="mb-4 space-y-4">
                                                    {loadingEditItemId === item.id ? (
                                                        <div className="flex justify-center p-8">
                                                            <Loader2 className="animate-spin text-orange-600" size={32} />
                                                        </div>
                                                    ) : (
                                                        <>
                                                            {/* Travelers Selector */}
                                                            <div className="mb-4 relative" ref={travelerPickerRefSidebar}>
                                                                <button
                                                                    onClick={(e) => {
                                                                        e.stopPropagation()
                                                                        setIsEditTravelerPickerOpen(!isEditTravelerPickerOpen)
                                                                    }}
                                                                    className="w-full flex items-center justify-between px-4 py-3 border border-gray-300 rounded-lg hover:border-gray-400 transition text-gray-700 font-medium"
                                                                >
                                                                    <span className="flex items-center gap-2">
                                                                        <span>👥</span>
                                                                        <span>{getTravelerSummary()}</span>
                                                                    </span>
                                                                    <ChevronLeft size={20} className="text-gray-600 rotate-180" />
                                                                </button>
                                                                <TravelerCounter
                                                                    isOpen={isEditTravelerPickerOpen}
                                                                    onClose={() => setIsEditTravelerPickerOpen(false)}
                                                                    tour={item.tour}
                                                                    timeSlot={editSelectedTimeSlot}
                                                                    reserved={editReserved}
                                                                    counts={editCounts}
                                                                    onUpdateCount={handleUpdateCount}
                                                                />
                                                            </div>

                                                            {/* Date Selector */}
                                                            <div className="mb-6 relative" ref={sidebarDatePickerRef}>
                                                                <button
                                                                    onClick={() => setIsEditDatePickerOpen(!isEditDatePickerOpen)}
                                                                    className="w-full flex items-center justify-between px-4 py-3 border border-gray-300 rounded-lg hover:border-gray-400 transition text-gray-700 font-medium"
                                                                >
                                                                    <span className="flex items-center gap-2">
                                                                        <span>📅</span>
                                                                        <span>
                                                                            {editSelectedDate
                                                                                ? new Date(editSelectedDate.date + 'T00:00:00').toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })
                                                                                : "Select date"
                                                                            }
                                                                        </span>
                                                                    </span>
                                                                    <ChevronLeft size={20} className="text-gray-600 rotate-180" />
                                                                </button>
                                                                <DatePicker
                                                                    isOpen={isEditDatePickerOpen}
                                                                    onClose={() => setIsEditDatePickerOpen(false)}
                                                                    tourId={item.tour.id}
                                                                    onDateSelect={handleEditDateSelect}
                                                                />
                                                            </div>

                                                            {/* Time Slot Selector */}
                                                            {editSelectedDate && editTimeSlots.length > 0 && editShowBookingButtons && (
                                                                <div className="mb-6">
                                                                    <label className="block text-sm font-semibold text-[#051036] mb-1">Select a starting time</label>
                                                                    <p className="text-sm text-gray-500 mb-3">
                                                                        {new Date(editSelectedDate.date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
                                                                    </p>
                                                                    <div className="flex flex-wrap gap-3">
                                                                        {editTimeSlots.map(slot => {
                                                                            const isSelected = editSelectedTimeSlot?.id === slot.id
                                                                            if (slot.sold_out) {
                                                                                return (
                                                                                    <span
                                                                                        key={slot.id}
                                                                                        aria-disabled="true"
                                                                                        title="Sold out"
                                                                                        className="flex flex-col items-center px-6 py-1 rounded-lg border border-gray-200 bg-gray-50 text-sm font-semibold text-gray-400 cursor-not-allowed"
                                                                                    >
                                                                                        <span className="line-through">{slot.start_time.split(':').slice(0, 2).join(':')}</span>
                                                                                        <span className="text-[10px] font-bold uppercase tracking-wide text-red-600">Sold out</span>
                                                                                    </span>
                                                                                )
                                                                            }
                                                                            return (
                                                                                <button
                                                                                    key={slot.id}
                                                                                    onClick={() => setEditSelectedTimeSlot(slot)}
                                                                                    className={`px-6 py-2.5 rounded-lg border text-sm font-semibold transition-all
                                                            ${isSelected
                                                                                            ? "bg-[#051036] text-white border-[#051036]"
                                                                                            : "bg-white text-[#051036] border-gray-400 hover:border-[#051036]"
                                                                                        }`}
                                                                                >
                                                                                    {slot.start_time.split(':').slice(0, 2).join(':')}
                                                                                </button>
                                                                            )
                                                                        })}
                                                                    </div>
                                                                </div>
                                                            )}

                                                            {/* Update/Cancel Buttons */}
                                                            <div className="flex items-center gap-2">
                                                                <button
                                                                    onClick={() => handleUpdateItem(item.id, item.tour!.id)}
                                                                    disabled={isUpdating}
                                                                    className="bg-blue-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-blue-700 transition flex items-center justify-center min-w-[100px] cursor-pointer"
                                                                >
                                                                    {isUpdating ? (
                                                                        <>
                                                                            <Loader2 className="animate-spin mr-2 h-4 w-4" />
                                                                            Updating...
                                                                        </>
                                                                    ) : (
                                                                        "Update"
                                                                    )}
                                                                </button>
                                                                <button
                                                                    onClick={handleCancelEdit}
                                                                    className="text-gray-600 hover:text-gray-900 font-medium px-4 py-2"
                                                                >
                                                                    Cancel
                                                                </button>
                                                            </div>
                                                        </>
                                                    )}
                                                </div>
                                            )}

                                            {/* Actions & Price (View Mode) */}
                                            {editingItemId !== item.id && (
                                                <div className="flex justify-between items-end">
                                                    <div className="flex gap-4">
                                                        <button
                                                            onClick={() => handleEditClick(item)}
                                                            className="flex items-center gap-1 px-4 py-1.5 border border-gray-300 rounded-full text-sm font-semibold text-[#051036] hover:bg-gray-50 cursor-pointer"
                                                        >
                                                            <Edit2 size={14} />
                                                            Edit
                                                        </button>
                                                        <button
                                                            onClick={() => handleDelete(item.id)}
                                                            className="p-2 text-gray-400 hover:text-red-500 transition-colors"
                                                        >
                                                            <Trash2 size={20} />
                                                        </button>
                                                    </div>
                                                    <div className="text-xl font-semibold text-[#051036]">
                                                        ${item.item_price}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Right Sidebar */}
                        <div className="lg:col-span-1 space-y-6">
                            {/* Summary Card */}
                            <div className="bg-white border border-gray-200 rounded-xl p-6">
                                <div className="flex justify-between items-start mb-1">
                                    <span className="text-lg font-semibold text-[#051036]">Subtotal ({cartItems.length} items)</span>
                                    <span className="text-lg font-semibold text-[#051036]">${subtotal.toFixed(2)}</span>
                                </div>
                                <p className="text-right text-xs text-teal-600 font-medium mb-6">All taxes and fees included</p>

                                <button
                                onClick={() => {
                                    router.push('/checkout')
                                }}
                                    // onClick={() => {
                                    //     if (isLoggedIn()) {
                                    //         router.push('/checkout')
                                    //     } else {
                                    //         setIsLoginOpen(true)
                                    //     }
                                    // }}
                                    className="block w-full bg-[#0071EB] text-white font-semibold py-3.5 rounded-full hover:bg-blue-600 transition-colors mb-4 text-center cursor-pointer"
                                >
                                    Go to checkout
                                </button>

                                <div className="flex items-center gap-2 text-sm text-gray-600">
                                    <Check size={18} className="text-teal-600" />
                                    <span>Free cancellation within 24 hours <br /><span className="text-gray-400 text-xs">Until 24 hours before activity</span></span>
                                </div>
                            </div>

                            {/* Why book with us */}
                            <div className="bg-white border border-gray-200 rounded-xl p-6">
                                <h3 className="font-semibold text-[#051036] mb-4">Why book with us?</h3>

                                <div className="space-y-4">
                                    <div className="flex items-start gap-3">
                                        <ShieldCheck size={20} className="text-gray-500 mt-0.5" />
                                        <span className="text-sm text-[#051036] font-medium">Secure payment</span>
                                    </div>
                                    <div className="flex items-start gap-3">
                                        <CreditCard size={20} className="text-gray-500 mt-0.5" />
                                        <span className="text-sm text-[#051036] font-medium">No hidden costs</span>
                                    </div>
                                    <div className="flex items-start gap-3">
                                        <Headphones size={20} className="text-gray-500 mt-0.5" />
                                        <span className="text-sm text-[#051036] font-medium">24/7 customer support worldwide</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </main>

            <AlertDialog open={isDeleteModalOpen} onOpenChange={setIsDeleteModalOpen}>
                <AlertDialogContent className="sm:max-w-md bg-white border-0 shadow-2xl rounded-2xl p-0 overflow-hidden">
                    {/* Decorative Header Background */}
                    <div className="bg-red-50 p-6 flex flex-col items-center justify-center border-b border-red-100">
                        <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4 shadow-inner">
                            <div className="w-10 h-10 bg-red-200 rounded-full flex items-center justify-center">
                                <Trash2 className="text-red-600 w-6 h-6" />
                            </div>
                        </div>
                        <AlertDialogTitle className="text-xl font-semibold text-gray-900 text-center">Delete Item</AlertDialogTitle>
                        <AlertDialogDescription className="text-center text-gray-600 mt-2 max-w-[280px]">
                            Are you sure you want to remove this tour from your cart?
                        </AlertDialogDescription>
                    </div>

                    <div className="p-6">
                        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-sm text-amber-800 flex gap-2 items-start mb-6">
                            <span className="mt-0.5">⚠️</span>
                            <span>This action cannot be undone. You will need to add it again if you change your mind.</span>
                        </div>

                        <div className="flex gap-3">
                            <AlertDialogCancel
                                disabled={isDeleting}
                                onClick={() => setIsDeleteModalOpen(false)}
                                className="flex-1 border-gray-200 hover:bg-gray-50 text-gray-700 font-semibold py-3 h-auto rounded-lg"
                            >
                                Keep Item
                            </AlertDialogCancel>
                            <AlertDialogAction
                                onClick={(e) => {
                                    e.preventDefault()
                                    confirmDelete()
                                }}
                                className="flex-1 bg-red-600 hover:bg-red-700 text-white font-semibold py-3 h-auto rounded-lg shadow-md shadow-red-200"
                                disabled={isDeleting}
                            >
                                {isDeleting ? (
                                    <div className="flex items-center justify-center gap-2">
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                        <span>Deleting...</span>
                                    </div>
                                ) : (
                                    "Yes, Delete"
                                )}
                            </AlertDialogAction>
                        </div>
                    </div>
                </AlertDialogContent>
            </AlertDialog>

            <AlertDialog open={messageModalOpen} onOpenChange={setMessageModalOpen}>
                <AlertDialogContent className="sm:max-w-md bg-white border-0 shadow-2xl rounded-2xl p-0 overflow-hidden">
                    <div className={`p-6 flex flex-col items-center justify-center border-b ${messageModalTitle === "Success" ? "bg-green-50 border-green-100" :
                        messageModalTitle === "Error" ? "bg-red-50 border-red-100" :
                            "bg-blue-50 border-blue-100"
                        }`}>
                        <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-4 shadow-inner ${messageModalTitle === "Success" ? "bg-green-100" :
                            messageModalTitle === "Error" ? "bg-red-100" :
                                "bg-blue-100"
                            }`}>
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${messageModalTitle === "Success" ? "bg-green-200" :
                                messageModalTitle === "Error" ? "bg-red-200" :
                                    "bg-blue-200"
                                }`}>
                                {messageModalTitle === "Success" ? (
                                    <CheckCircle2 className="text-green-600 w-6 h-6" />
                                ) : messageModalTitle === "Error" || messageModalTitle === "Missing Selection" ? (
                                    <AlertCircle className="text-red-600 w-6 h-6" />
                                ) : (
                                    <ShieldCheck className="text-blue-600 w-6 h-6" />
                                )}
                            </div>
                        </div>
                        <AlertDialogTitle className="text-xl font-semibold text-gray-900 text-center">{messageModalTitle}</AlertDialogTitle>
                        <AlertDialogDescription className="text-center text-gray-600 mt-2 max-w-[280px]">
                            {messageModalContent}
                        </AlertDialogDescription>
                    </div>
                    <AlertDialogFooter className="p-6 pt-0 bg-white">
                        <AlertDialogAction
                            onClick={() => setMessageModalOpen(false)}
                            className={`w-full cursor-pointer py-3 h-auto rounded-lg font-semibold text-white shadow-md transition-all ${messageModalTitle === "Success" ? "bg-green-600 hover:bg-green-700 shadow-green-200" :
                                messageModalTitle === "Error" ? "bg-red-600 hover:bg-red-700 shadow-red-200" :
                                    "bg-[#051036] hover:bg-[#0a1e5c] shadow-blue-200"
                                }`}
                        >
                            OK, Got it
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>


            <Footer />

            <LoginModal
                isOpen={isLoginOpen}
                onClose={() => setIsLoginOpen(false)}
                onSwitchToRegister={() => {
                    setIsLoginOpen(false)
                    setIsRegisterOpen(true)
                }}
            />
            <RegisterModal
                isOpen={isRegisterOpen}
                onClose={() => setIsRegisterOpen(false)}
                onSwitchToLogin={() => {
                    setIsRegisterOpen(false)
                    setIsLoginOpen(true)
                }}
            />
        </div>
    )
}
