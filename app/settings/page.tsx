"use client"

import React, { useState, useEffect } from "react"
import Navbar from "@/components/navbar"
import Footer from "@/components/footer"
import { User, Bell, CreditCard, ChevronDown, Loader2, AlertTriangle, Trash2, History, Calendar, DollarSign, Tag } from "lucide-react"
import { getUserProfile, updateUserProfile, deleteUserAccount, removeTokens, profileWhatsApp } from "@/services/authService"
import { getBookingHistory, cancelBookingItem } from "@/services/tourService"
import { canCustomerCancel } from "@/lib/cancellation"
import { WhatsAppInput, parseWhatsApp } from "@/components/whatsapp-input"
import { useRouter } from "next/navigation"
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

type BookingStatus = 'processing' | 'confirmed' | 'completed' | 'cancelled'

const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
    processing: 'Processing',
    confirmed: 'Confirmed',
    completed: 'Completed',
    cancelled: 'Cancelled',
}

const BOOKING_STATUS_STYLES: Record<BookingStatus, string> = {
    processing: 'bg-amber-50 text-amber-600',
    confirmed: 'bg-green-50 text-green-600',
    completed: 'bg-blue-50 text-blue-600',
    cancelled: 'bg-red-50 text-red-600',
}

// Older bookings may still carry open / in_review / accepted.
const toBookingStatus = (status?: string | null): BookingStatus => {
    switch ((status || '').toLowerCase()) {
        case 'accepted':
        case 'confirmed':
            return 'confirmed'
        case 'completed':
            return 'completed'
        case 'cancelled':
        case 'canceled':
            return 'cancelled'
        default:
            return 'processing'
    }
}

export default function SettingsPage() {
    const router = useRouter()
    const [profile, setProfile] = useState<any>(null)
    const [loading, setLoading] = useState(true)
    const [saveLoading, setSaveLoading] = useState(false)
    const [deleteLoading, setDeleteLoading] = useState(false)
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
    const [activeTab, setActiveTab] = useState<'personal' | 'history'>('personal')
    const [bookings, setBookings] = useState<any[]>([])
    const [bookingsLoading, setBookingsLoading] = useState(false)
    // The tour the customer is about to cancel, with the mandatory reason.
    const [cancelTarget, setCancelTarget] = useState<{ bookingId: number; itemId: number; title: string } | null>(null)
    const [cancelReason, setCancelReason] = useState('')
    const [cancelError, setCancelError] = useState('')
    const [cancelLoading, setCancelLoading] = useState(false)

    // Alert Dialog state
    const [alertDialogState, setAlertDialogState] = useState<{
        isOpen: boolean;
        title: string;
        description: string;
        type: 'success' | 'error' | 'info';
    }>({
        isOpen: false,
        title: "",
        description: "",
        type: 'info'
    })

    const showAlert = (title: string, description: string, type: 'success' | 'error' | 'info' = 'info') => {
        setAlertDialogState({ isOpen: true, title, description, type })
    }

    const [formData, setFormData] = useState({
        first_name: "",
        last_name: "",
        email: "",
        phone: "",
        day: "",
        month: "",
        year: ""
    })

    // Dropdown options
    const days = Array.from({ length: 31 }, (_, i) => (i + 1).toString().padStart(2, '0'))
    const months = [
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"
    ]
    const years = Array.from({ length: 121 }, (_, i) => (2026 - i).toString())

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const data = await getUserProfile()
                setProfile(data)

                // Parse dob (YYYY-MM-DD)
                let d = "", m = "", y = ""
                if (data.dob) {
                    const parts = data.dob.split('-')
                    y = parts[0]
                    m = months[parseInt(parts[1]) - 1]
                    d = parts[2]
                }

                setFormData({
                    first_name: data.first_name || "",
                    last_name: data.last_name || "",
                    email: data.email || "",
                    phone: profileWhatsApp(data),
                    day: d,
                    month: m,
                    year: y
                })
            } catch (err) {
                console.error("Failed to load profile", err)
            } finally {
                setLoading(false)
            }
        }
        fetchProfile()
    }, [])

    useEffect(() => {
        if (activeTab === 'history') {
            fetchBookings()
        }
    }, [activeTab])

    const fetchBookings = async () => {
        setBookingsLoading(true)
        try {
            const data = await getBookingHistory()
            setBookings(data.results || [])
        } catch (err) {
            console.error("Failed to fetch bookings", err)
        } finally {
            setBookingsLoading(false)
        }
    }

    const openCancel = (bookingId: number, itemId: number, title: string) => {
        setCancelTarget({ bookingId, itemId, title })
        setCancelReason('')
        setCancelError('')
    }

    const handleCancelConfirm = async () => {
        if (!cancelTarget) return
        const reason = cancelReason.trim()
        if (!reason) {
            setCancelError('Please tell us why you are cancelling.')
            return
        }
        setCancelLoading(true)
        try {
            await cancelBookingItem(cancelTarget.bookingId, cancelTarget.itemId, reason)
            setCancelTarget(null)
            showAlert('Tour cancelled', `"${cancelTarget.title}" has been cancelled.`, 'info')
            fetchBookings()
        } catch (err: any) {
            setCancelError(err?.message || 'Failed to cancel this tour.')
        } finally {
            setCancelLoading(false)
        }
    }

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target
        setFormData(prev => ({ ...prev, [name]: value }))
    }

    const handleSave = async () => {
        // WhatsApp is required, with a country code picked from the list.
        const whatsapp = parseWhatsApp(formData.phone)
        if (!whatsapp.iso || whatsapp.local.replace(/\D/g, "").length < 4) {
            showAlert("WhatsApp required", "Select your country code and enter your WhatsApp number.", 'error')
            return
        }
        setSaveLoading(true)
        try {
            let formattedDob = null
            if (formData.year && formData.month && formData.day) {
                const monthIndex = (months.indexOf(formData.month) + 1).toString().padStart(2, '0')
                formattedDob = `${formData.year}-${monthIndex}-${formData.day.padStart(2, '0')}`
            }

            const payload = {
                first_name: formData.first_name,
                last_name: formData.last_name,
                email: formData.email,
                phone: formData.phone,
                dob: formattedDob
            }

            await updateUserProfile(payload)
            showAlert("Success", "Settings updated successfully!", 'success')
        } catch (err: any) {
            showAlert("Error", err.message || "Failed to update settings", 'error')
        } finally {
            setSaveLoading(false)
        }
    }

    const handleDeleteConfirm = async () => {
        setDeleteLoading(true)
        try {
            await deleteUserAccount()
            removeTokens()
            router.push('/')
        } catch (err: any) {
            showAlert("Error", err.message || "Failed to delete account", 'error')
        } finally {
            setDeleteLoading(false)
            setIsDeleteModalOpen(false)
        }
    }

    if (loading) {
        return (
            <div className="min-h-screen bg-white">
                <Navbar />
                <div className="flex items-center justify-center p-32">
                    <Loader2 className="animate-spin text-orange-500" size={40} />
                </div>
                <Footer />
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-white text-[#051036]">
            <Navbar />

            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                <div className="flex flex-col lg:flex-row gap-8">
                    {/* Sidebar */}
                    <div className="w-full lg:w-1/4 border border-gray-100 rounded-xl overflow-hidden self-start shadow-sm">
                        <div className="bg-[#1A2B49] p-8 text-white text-center">
                            <h2 className="text-2xl font-bold mb-1">{profile?.first_name} {profile?.last_name}</h2>
                            <p className="text-gray-300 text-sm">Account</p>
                        </div>
                        <nav className="bg-[#F5F7FA]">
                            <button
                                onClick={() => setActiveTab('personal')}
                                className={` cursor-pointer w-full flex items-center gap-3 p-4 transition-colors border-b border-gray-100 ${activeTab === 'personal' ? 'bg-white font-bold text-[#051036]' : 'text-gray-600 hover:bg-white'}`}
                            >
                                <User size={20} className={activeTab === 'personal' ? 'text-[#051036]' : 'text-gray-500'} />
                                <span>Personal details</span>
                            </button>
                            <button
                                onClick={() => setActiveTab('history')}
                                className={` cursor-pointer w-full flex items-center gap-3 p-4 transition-colors ${activeTab === 'history' ? 'bg-white font-bold text-[#051036]' : 'text-gray-600 hover:bg-white'}`}
                            >
                                <History size={20} className={activeTab === 'history' ? 'text-[#051036]' : 'text-gray-500'} />
                                <span>Booking History</span>
                            </button>
                        </nav>
                    </div>

                    {/* Main Content */}
                    <div className="w-full lg:w-3/4">
                        {activeTab === 'personal' ? (
                            <div className="space-y-10">
                                {/* Profile Details */}
                                <section>
                                    <h3 className="text-xl font-bold mb-6">Profile Details</h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-2">
                                        <div className="relative">
                                            <label className="absolute -top-2.5 left-3 px-1 bg-white text-xs text-gray-500 z-10">First Name</label>
                                            <input
                                                type="text"
                                                name="first_name"
                                                value={formData.first_name}
                                                onChange={handleChange}
                                                className="w-full px-4 py-4 border border-gray-300 rounded-lg focus:border-[#1A2B49] outline-none transition font-medium"
                                            />
                                        </div>
                                        <div className="relative">
                                            <label className="absolute -top-2.5 left-3 px-1 bg-white text-xs text-gray-500 z-10">Last Name</label>
                                            <input
                                                type="text"
                                                name="last_name"
                                                value={formData.last_name}
                                                onChange={handleChange}
                                                className="w-full px-4 py-4 border border-gray-300 rounded-lg focus:border-[#1A2B49] outline-none transition font-medium"
                                            />
                                        </div>
                                    </div>
                                </section>

                                <div className="border-t border-gray-100 my-2"></div>

                                {/* Contact Details */}
                                <section>
                                    <h3 className="text-xl font-bold mb-6">Contact Details</h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div className="relative">
                                            <label className="absolute -top-2.5 left-3 px-1 bg-gray-100 text-xs text-gray-500 z-10">Email</label>
                                            <input
                                                type="email"
                                                name="email"
                                                value={formData.email}
                                                onChange={handleChange}
                                                className="w-full px-4 py-4 border border-gray-300 rounded-lg bg-gray-100 text-gray-600 outline-none font-medium"
                                            />
                                        </div>
                                        <div className="relative">
                                            <label className="absolute -top-2.5 left-3 px-1 bg-white text-xs text-gray-500 z-10">WhatsApp</label>
                                            <WhatsAppInput
                                                id="settings-whatsapp"
                                                value={formData.phone}
                                                onChange={(phone) => setFormData(prev => ({ ...prev, phone }))}
                                                fieldClassName="rounded-lg border border-gray-300 py-4 px-4 font-medium focus:border-[#1A2B49]"
                                                activeItemClassName="bg-blue-50 text-blue-700"
                                            />
                                        </div>
                                    </div>
                                </section>

                                <div className="border-t border-gray-100 my-2"></div>

                                {/* Date of Birth */}
                                <section>
                                    <h3 className="text-xl font-bold mb-6">Date of birth</h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                                        <div className="relative">
                                            <select
                                                name="day"
                                                value={formData.day}
                                                onChange={handleChange}
                                                className="w-full px-4 py-4 border border-gray-300 rounded-lg focus:border-[#1A2B49] outline-none transition font-medium bg-white appearance-none"
                                            >
                                                <option value="">Day</option>
                                                {days.map(d => <option key={d} value={d}>{d}</option>)}
                                            </select>
                                            <ChevronDown size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
                                        </div>
                                        <div className="relative">
                                            <select
                                                name="month"
                                                value={formData.month}
                                                onChange={handleChange}
                                                className="w-full px-4 py-4 border border-gray-300 rounded-lg focus:border-[#1A2B49] outline-none transition font-medium bg-white appearance-none"
                                            >
                                                <option value="">Month</option>
                                                {months.map(m => <option key={m} value={m}>{m}</option>)}
                                            </select>
                                            <ChevronDown size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
                                        </div>
                                        <div className="relative">
                                            <select
                                                name="year"
                                                value={formData.year}
                                                onChange={handleChange}
                                                className="w-full px-4 py-4 border border-gray-300 rounded-lg focus:border-[#1A2B49] outline-none transition font-medium bg-white appearance-none"
                                            >
                                                <option value="">Year</option>
                                                {years.map(y => <option key={y} value={y}>{y}</option>)}
                                            </select>
                                            <ChevronDown size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
                                        </div>
                                    </div>
                                </section>

                                {/* Save Button */}
                                <div className="pt-4">
                                    <button
                                        onClick={handleSave}
                                        disabled={saveLoading}
                                        className="bg-orange-300 text-[#1A2B49] px-10 py-3 rounded-full font-bold hover:bg-orange-500 transition-colors flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                                    >
                                        {saveLoading && <Loader2 size={16} className="animate-spin" />}
                                        Save
                                    </button>
                                </div>

                                <div className="border-t border-gray-100 my-2"></div>

                                {/* Delete Account */}
                                <div className="pt-2">
                                    <button
                                        onClick={() => setIsDeleteModalOpen(true)}
                                        className="cursor-pointer text-red-600 font-bold hover:underline underline-offset-4 decoration-current"
                                    >
                                        Delete Account
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-6">
                                <h3 className="text-xl font-bold mb-6">Booking History</h3>
                                {bookingsLoading ? (
                                    <div className="flex justify-center p-12">
                                        <Loader2 className="animate-spin text-orange-500" size={32} />
                                    </div>
                                ) : bookings.length === 0 ? (
                                    <div className="text-center p-12 bg-gray-50 rounded-xl border border-dashed border-gray-300">
                                        <History size={48} className="mx-auto text-gray-400 mb-4" />
                                        <p className="text-gray-500 font-medium">No bookings found in your history.</p>
                                    </div>
                                ) : (
                                    <div className="overflow-x-auto rounded-xl border border-gray-100 shadow-sm">
                                        <table className="w-full text-left border-collapse">
                                            <thead>
                                                <tr className="bg-[#F5F7FA] border-b border-gray-100">
                                                    <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-gray-600">Booking ID</th>
                                                    <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-gray-600">Booked on</th>
                                                    <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-gray-600">Tours</th>
                                                    <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-gray-600">Total Price</th>
                                                    <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-gray-600">Status</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-50">
                                                {bookings.map((booking) => {
                                                    const bookingStatus = toBookingStatus(booking.status)
                                                    return (
                                                    <tr key={booking.id} className="hover:bg-gray-50 transition-colors">
                                                        <td className="px-6 py-5">
                                                            <div className="flex items-center gap-2">
                                                                <Tag size={16} className="text-blue-500" />
                                                                <span className="font-bold text-[#051036]">#{booking.id}</span>
                                                            </div>
                                                        </td>
                                                        <td className="px-6 py-5">
                                                            <div className="flex items-center gap-2 text-gray-600">
                                                                <Calendar size={16} />
                                                                <span>{new Date(booking.created_at).toLocaleDateString()}</span>
                                                            </div>
                                                        </td>
                                                        <td className="px-6 py-5 min-w-[260px]">
                                                            <ul className="space-y-3">
                                                                {(Array.isArray(booking.items) ? booking.items : []).map((item: any) => {
                                                                    const tour = item.tour_plan && typeof item.tour_plan === 'object' ? item.tour_plan : null
                                                                    const slot = item.time_slot && typeof item.time_slot === 'object' ? item.time_slot : null
                                                                    const title = tour?.title || 'Tour'
                                                                    const itemCancelled = item.status === 'cancelled' || bookingStatus === 'cancelled'
                                                                    return (
                                                                        <li key={item.id} className="text-sm">
                                                                            <p className={`font-semibold text-[#051036] ${itemCancelled ? 'line-through opacity-60' : ''}`}>{title}</p>
                                                                            {slot?.tour_date?.date && slot.start_time && (
                                                                                <p className="text-gray-500">
                                                                                    {new Date(slot.tour_date.date + 'T00:00:00').toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                                                                                    {' · '}{String(slot.start_time).slice(0, 5)}
                                                                                </p>
                                                                            )}
                                                                            {item.status === 'cancelled' && bookingStatus !== 'cancelled' && (
                                                                                <>
                                                                                    <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ${BOOKING_STATUS_STYLES.cancelled}`}>Cancelled</span>
                                                                                    {item.cancelled_reason && (
                                                                                        <p className="mt-1 text-xs text-gray-500 break-words">Reason: {item.cancelled_reason}</p>
                                                                                    )}
                                                                                </>
                                                                            )}
                                                                            {canCustomerCancel({ status: bookingStatus }, item) && (
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() => openCancel(booking.id, item.id, title)}
                                                                                    className="mt-1 block cursor-pointer text-xs font-bold text-red-600 underline-offset-4 hover:underline"
                                                                                >
                                                                                    Cancel this tour
                                                                                </button>
                                                                            )}
                                                                        </li>
                                                                    )
                                                                })}
                                                            </ul>
                                                        </td>
                                                        <td className="px-6 py-5">
                                                            <div className="flex items-center gap-1 text-green-600 font-bold">
                                                                <DollarSign size={16} />
                                                                <span>{booking.total_price}</span>
                                                            </div>
                                                        </td>
                                                        <td className="px-6 py-5">
                                                            <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide ${BOOKING_STATUS_STYLES[bookingStatus]}`}>
                                                                {BOOKING_STATUS_LABELS[bookingStatus]}
                                                            </span>
                                                            {bookingStatus === 'cancelled' && booking.cancelled_reason && (
                                                                <p className="mt-2 max-w-[220px] text-xs text-gray-500 break-words">Reason: {booking.cancelled_reason}</p>
                                                            )}
                                                        </td>
                                                    </tr>
                                                    )
                                                })}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </main>

            {/* Delete Confirmation Modal */}
            {isDeleteModalOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-2xl p-8 max-w-md w-full mx-4 shadow-2xl scale-95 animate-in zoom-in duration-200">
                        <div className="flex flex-col items-center text-center">
                            <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mb-6">
                                <AlertTriangle className="text-red-600 w-8 h-8" />
                            </div>
                            <h2 className="text-2xl font-bold text-[#051036] mb-2">Delete Account?</h2>
                            <p className="text-gray-500 mb-8">
                                Ar you sure you want to delete your account? This action is permanent and cannot be undone. All your data will be permanently removed.
                            </p>
                            <div className="flex flex-col sm:flex-row gap-3 w-full">
                                <button
                                    onClick={handleDeleteConfirm}
                                    disabled={deleteLoading}
                                    className="flex-1 bg-red-600 text-white font-bold py-3 px-6 rounded-xl hover:bg-red-700 transition flex items-center justify-center gap-2 disabled:opacity-50"
                                >
                                    {deleteLoading ? <Loader2 size={18} className="animate-spin" /> : <Trash2 size={18} />}
                                    Delete
                                </button>
                                <button
                                    onClick={() => setIsDeleteModalOpen(false)}
                                    disabled={deleteLoading}
                                    className="flex-1 bg-gray-100 text-gray-700 font-bold py-3 px-6 rounded-xl hover:bg-gray-200 transition disabled:opacity-50"
                                >
                                    Cancel
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Cancel Tour Modal: the reason is mandatory */}
            {cancelTarget && (
                <div
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm animate-in fade-in duration-200"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="cancel-tour-title"
                >
                    <div className="bg-white rounded-2xl p-8 max-w-md w-full mx-4 shadow-2xl">
                        <h2 id="cancel-tour-title" className="text-2xl font-bold text-[#051036] mb-2">Cancel this tour?</h2>
                        <p className="text-gray-500 mb-5">
                            You are cancelling <span className="font-semibold text-[#051036]">{cancelTarget.title}</span>. This cannot be undone.
                        </p>
                        <label htmlFor="cancel-reason" className="block text-sm font-bold text-[#051036] mb-2">
                            Reason for cancellation <span className="text-red-600">*</span>
                        </label>
                        <textarea
                            id="cancel-reason"
                            value={cancelReason}
                            onChange={(e) => { setCancelReason(e.target.value); setCancelError('') }}
                            rows={4}
                            maxLength={1000}
                            placeholder="Please tell us why you are cancelling"
                            aria-invalid={cancelError ? true : undefined}
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:border-[#1A2B49] outline-none transition font-medium bg-white"
                        />
                        {cancelError && <p role="alert" className="mt-2 text-sm font-medium text-red-600">{cancelError}</p>}
                        <div className="mt-6 flex flex-col sm:flex-row gap-3 w-full">
                            <button
                                onClick={handleCancelConfirm}
                                disabled={cancelLoading}
                                className="flex-1 cursor-pointer bg-red-600 text-white font-bold py-3 px-6 rounded-xl hover:bg-red-700 transition flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {cancelLoading && <Loader2 size={18} className="animate-spin" />}
                                Cancel tour
                            </button>
                            <button
                                onClick={() => setCancelTarget(null)}
                                disabled={cancelLoading}
                                className="flex-1 cursor-pointer bg-gray-100 text-gray-700 font-bold py-3 px-6 rounded-xl hover:bg-gray-200 transition disabled:opacity-50"
                            >
                                Keep booking
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Success/Error Alert Dialog */}
            <AlertDialog open={alertDialogState.isOpen} onOpenChange={(open) => setAlertDialogState(prev => ({ ...prev, isOpen: open }))}>
                <AlertDialogContent className="bg-white rounded-2xl p-8 max-w-sm">
                    <AlertDialogHeader>
                        <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-4 mx-auto ${alertDialogState.type === 'success' ? 'bg-green-50' : alertDialogState.type === 'error' ? 'bg-red-50' : 'bg-blue-50'}`}>
                            {alertDialogState.type === 'success' ? (
                                <DollarSign className="text-green-600 w-8 h-8" />
                            ) : alertDialogState.type === 'error' ? (
                                <AlertTriangle className="text-red-600 w-8 h-8" />
                            ) : (
                                <Bell className="text-blue-600 w-8 h-8" />
                            )}
                        </div>
                        <AlertDialogTitle className="text-2xl font-bold text-[#051036] text-center">
                            {alertDialogState.title}
                        </AlertDialogTitle>
                        <AlertDialogDescription className="text-gray-500 text-center text-base pt-2">
                            {alertDialogState.description}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter className="pt-6 sm:justify-center">
                        <AlertDialogAction className="bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 px-12 rounded-full transition-all shadow-lg shadow-orange-500/20 border-none outline-none">
                            OK
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            <Footer />
        </div>
    )
}
