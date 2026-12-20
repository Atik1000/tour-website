import { API_BASE_URL, readErrorMessage } from "./authService";

export interface TourImage {
    id: number;
    file: string;
    status: string;
    /** The API returns images in this order; the first one is the cover. */
    sort_order?: number;
}

export interface TourLocation {
    id: number;
    name: string;
    description: string;
    created_at: string;
}

export interface TourPlan {
    id: number;
    locations: TourLocation[];
    images: TourImage[];
    title: string;
    description: string;
    max_adults: number;
    price_adult: string;
    adult_age_min: number;
    adult_age_max: number;
    max_children: number;
    price_child: string;
    child_age_min: number;
    child_age_max: number;
    max_infants: number;
    price_infant: string;
    infant_age_min: number;
    infant_age_max: number;
    max_youth: number;
    price_youth: string;
    youth_age_min: number;
    youth_age_max: number;
    contact_person_name?: string | null;
    contact_person_whatsapp?: string | null;
    contact_person_email?: string | null;
    free_cancellation: boolean;
    pickup_included: boolean;
    highlights: string[];
    full_description: string | null;
    includes: string[];
    excludes: string[];
    not_suitable_for: string[];
    not_allowed: string[];
    know_before_you_go: string[];
    /** Legacy; replaced by the hours range below. */
    duration_days?: number | null;
    /** Tour length in hours, e.g. 2 and 3 for "2 - 3 hours". */
    duration_hours_min?: number | string | null;
    duration_hours_max?: number | string | null;
    /** Ready-to-show text from the API, when it sends one. */
    duration_label?: string | null;
    /** "live" = live guide in English (default when absent) | "audio" = audio guide. */
    guide_type?: "live" | "audio" | null;
    status: string;
    is_active: boolean;
    created_at: string;
    updated_at: string;
}

/** Hours as hours + minutes: 2.5 -> "2h 30m", 2 -> "2h", 0.75 -> "45m". */
export function formatHoursMinutes(hours: number): string {
    const total = Math.round(hours * 60);
    const h = Math.floor(total / 60);
    const m = total % 60;
    if (h && m) return `${h}h ${m}m`;
    return h ? `${h}h` : `${m}m`;
}

/** Duration text for a tour: "2h 30m - 3h", "1h", or "" when none is set. */
export function tourDurationLabel(tour?: Pick<TourPlan, "duration_label" | "duration_hours_min" | "duration_hours_max"> | null): string {
    if (!tour) return "";
    const toNumber = (v?: number | string | null) => {
        if (v === null || v === undefined || String(v).trim() === "") return null;
        const n = Number(v);
        return Number.isFinite(n) && n > 0 ? n : null;
    };
    const lo = toNumber(tour.duration_hours_min) ?? toNumber(tour.duration_hours_max);
    const hi = toNumber(tour.duration_hours_max) ?? toNumber(tour.duration_hours_min);
    if (lo === null || hi === null) return tour.duration_label || "";
    const a = formatHoursMinutes(Math.min(lo, hi));
    const b = formatHoursMinutes(Math.max(lo, hi));
    return a === b ? a : `${a} - ${b}`;
}

export interface TourPlanResponse {
    count: number;
    next: string | null;
    previous: string | null;
    results: TourPlan[];
}

export interface TourFilterParams {
    page?: number;
    duration_hours_min?: number;
    duration_hours_max?: number;
    price_adult_min?: number;
    price_adult_max?: number;
    search?: string;
    /** yyyy-MM-dd: only tours with a bookable time on this day (filtered by the API, before paging). */
    date?: string;
}

export async function getTourPlans(params: TourFilterParams = {}): Promise<TourPlanResponse> {
    const queryParams = new URLSearchParams();

    if (params.page) queryParams.append("page", params.page.toString());
    else queryParams.append("page", "1");

    if (params.duration_hours_min !== undefined) queryParams.append("duration_hours_min", params.duration_hours_min.toString());
    if (params.duration_hours_max !== undefined) queryParams.append("duration_hours_max", params.duration_hours_max.toString());
    if (params.price_adult_min !== undefined) queryParams.append("price_adult_min", params.price_adult_min.toString());
    if (params.price_adult_max !== undefined) queryParams.append("price_adult_max", params.price_adult_max.toString());
    if (params.search) queryParams.append("search", params.search);
    if (params.date) queryParams.append("date", params.date);

    const response = await fetch(`${API_BASE_URL}/tour/plan/?${queryParams.toString()}`, {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
        },
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        let errorMessage = "Failed to fetch tour plans";
        if (errorData.non_field_errors && Array.isArray(errorData.non_field_errors)) {
            errorMessage = errorData.non_field_errors[0];
        } else {
            errorMessage = errorData.message || errorMessage;
        }
        throw new Error(errorMessage);
    }

    return response.json();
}

export async function getTourById(id: number | string): Promise<TourPlan> {
    const response = await fetch(`${API_BASE_URL}/tour/plan/${id}`, {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
        },
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        let errorMessage = "Failed to fetch tour details";
        if (errorData.non_field_errors && Array.isArray(errorData.non_field_errors)) {
            errorMessage = errorData.non_field_errors[0];
        } else {
            errorMessage = errorData.message || errorMessage;
        }
        throw new Error(errorMessage);
    }

    return response.json();
}

export interface TourDate {
    id: number;
    date: string;
    is_active: boolean;
    created_at: string;
    tour_plan: number;
}

export interface TourDateResponse {
    count: number;
    next: string | null;
    previous: string | null;
    results: TourDate[];
}

interface Paginated<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}

/**
 * Every page of a paginated list, merged. The API returns 20 rows per page and has no
 * page-size option, so reading only the first page hides all later dates.
 * Any failed page rejects: a partial list would look like dates that were removed.
 */
async function fetchAllPages<T>(path: string, errorFallback: string): Promise<Paginated<T>> {
    const fetchPage = async (page: number): Promise<Paginated<T>> => {
        const response = await fetch(`${API_BASE_URL}${path}${page > 1 ? `?page=${page}` : ""}`, {
            method: "GET",
            headers: {
                "Content-Type": "application/json",
            },
        });
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            if (errorData.non_field_errors && Array.isArray(errorData.non_field_errors)) {
                throw new Error(errorData.non_field_errors[0]);
            }
            throw new Error(errorData.message || errorFallback);
        }
        return response.json();
    };

    const first = await fetchPage(1);
    const firstResults = first.results || [];
    if (!first.next || firstResults.length === 0) return { ...first, results: firstResults };

    const pageCount = Math.ceil(first.count / firstResults.length);
    const rest = await Promise.all(
        Array.from({ length: pageCount - 1 }, (_, i) => fetchPage(i + 2))
    );
    return { ...first, next: null, results: [firstResults, ...rest.map(r => r.results || [])].flat() };
}

/** All dates of a tour that can be booked. */
export async function getTourDates(tourId: number | string): Promise<TourDateResponse> {
    const data = await fetchAllPages<TourDate>(`/tour/plan/date/${tourId}`, "Failed to fetch tour dates");
    // A date paused by an admin is not offered at all.
    return { ...data, results: data.results.filter(date => date.is_active !== false) };
}

export interface TourTimeSlot {
    id: number;
    start_time: string;
    end_time: string | null;
    available_adults: number;
    available_children: number;
    available_infants: number;
    available_youth: number;
    is_active: boolean;
    /** Still listed, but no longer bookable. */
    sold_out?: boolean;
    created_at: string;
    tour_date: number | TourDate;
}

export interface TourTimeSlotResponse {
    count: number;
    next: string | null;
    previous: string | null;
    results: TourTimeSlot[];
}

export async function getTourTimeSlots(tourDateId: number | string): Promise<TourTimeSlotResponse> {
    const data = await fetchAllPages<TourTimeSlot>(`/tour/plan/date/time/${tourDateId}`, "Failed to fetch tour time slots");

    // Paused times, and every time of a paused date, are not offered at all.
    // Sold-out times stay listed so the page can show them as sold out.
    return {
        ...data,
        results: data.results.filter(slot =>
            slot.is_active !== false &&
            !(slot.tour_date && typeof slot.tour_date === "object" && slot.tour_date.is_active === false)
        ),
    };
}

const SLOT_LOOKUP_BATCH = 10;

/**
 * The date a time slot belongs to. Cart items only carry the slot id, so the tour's
 * dates are searched, a batch at a time. Null when the slot is no longer offered.
 */
export async function findTourSlot(
    tourId: number | string,
    slotId: number,
): Promise<{ date: TourDate; slot: TourTimeSlot; slots: TourTimeSlot[] } | null> {
    const dates = (await getTourDates(tourId)).results;
    for (let i = 0; i < dates.length; i += SLOT_LOOKUP_BATCH) {
        const batch = await Promise.all(
            dates.slice(i, i + SLOT_LOOKUP_BATCH).map(async date => ({
                date,
                slots: (await getTourTimeSlots(date.id)).results,
            }))
        );
        for (const { date, slots } of batch) {
            const slot = slots.find(s => s.id === slotId);
            if (slot) return { date, slot, slots };
        }
    }
    return null;
}

export interface AddToCartPayload {
    num_adults: number;
    num_children: number;
    num_infants: number;
    num_youth: number;
    num_student_eu: number;
    tour_plan: number;
    time_slot: number;
}

export interface AddToCartResponse {
    id: number;
    num_adults: number;
    num_children: number;
    num_infants: number;
    item_price: number;
    num_youth: number;
    num_student_eu: number;
    created_at: string;
    updated_at: string;
    user: number;
    tour_plan: number;
    time_slot: number;
}

export async function addToCart(payload: AddToCartPayload): Promise<AddToCartResponse> {
    const response = await fetch(`${API_BASE_URL}/tour/cart/`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        let errorMessage = "Failed to add item to cart";
        if (errorData.non_field_errors && Array.isArray(errorData.non_field_errors)) {
            errorMessage = errorData.non_field_errors[0];
        } else if (Array.isArray(errorData.time_slot) && typeof errorData.time_slot[0] === "string") {
            // A time paused or sold out since the page loaded.
            errorMessage = errorData.time_slot[0];
        } else {
            errorMessage = errorData.message || errorMessage;
        }
        throw new Error(errorMessage);
    }

    return response.json();
}

export interface CartItem {
    id: number;
    /** When the backend releases this item and its tickets (created_at + 30 min). */
    expires_at?: string | null;
    num_adults: number;
    num_children: number;
    num_infants: number;
    item_price: string;
    num_youth: number;
    num_student_eu: number;
    created_at: string;
    updated_at: string;
    user: number | null;
    tour_plan: number;
    time_slot: number;
}

export interface CartResponse {
    count: number;
    next: string | null;
    previous: string | null;
    results: CartItem[];
}

export interface TravelerDetail {
    name: string;
    email: string;
}

export interface SingleItemPayload {
    num_adults: number;
    num_children: number;
    num_infants: number;
    num_youth: number;
    num_student_eu: number;
    tour_plan: number;
    time_slot: number;
}

export interface BookingPayload {
    cart_item_ids?: number[]; // Array of integers, optional for book now
    book_now?: string; // "true"
    single_item?: SingleItemPayload;
    traveler_details: TravelerDetail[];
    full_name?: string;
    email?: string;
    country?: string;
    phone?: string;
}

export async function createBooking(payload: BookingPayload, token?: string): Promise<any> {
    const headers: HeadersInit = {
        "Content-Type": "application/json",
    };

    if (token) {
        headers["Authorization"] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}/tour/booking/`, {
        method: "POST",
        headers: headers,
        // The booking endpoint requires the number as `whatsapp`.
        body: JSON.stringify(payload.phone !== undefined ? { ...payload, whatsapp: payload.phone } : payload),
    });

    if (!response.ok) {
        throw new Error(await readErrorMessage(response, "We couldn't complete your booking. Please try again."));
    }

    return response.json();
}

export async function getCart(cartIds: number[]): Promise<CartResponse> {
    const idsParam = cartIds.join(",");
    const response = await fetch(`${API_BASE_URL}/tour/cart/?cart_ids=${idsParam}`, {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
        },
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        let errorMessage = "Failed to fetch cart items";
        if (errorData.non_field_errors && Array.isArray(errorData.non_field_errors)) {
            errorMessage = errorData.non_field_errors[0];
        } else {
            errorMessage = errorData.message || errorMessage;
        }
        throw new Error(errorMessage);
    }

    return response.json();
}

export async function getCartItem(id: number): Promise<CartItem> {
    const response = await fetch(`${API_BASE_URL}/tour/cart/${id}`, {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
        },
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        let errorMessage = "Failed to fetch cart item";
        if (errorData.non_field_errors && Array.isArray(errorData.non_field_errors)) {
            errorMessage = errorData.non_field_errors[0];
        } else {
            errorMessage = errorData.message || errorMessage;
        }
        throw new Error(errorMessage);
    }

    return response.json();
}

export async function updateCartItem(id: number, payload: Partial<AddToCartPayload>): Promise<CartItem> {
    const response = await fetch(`${API_BASE_URL}/tour/cart/${id}`, {
        method: "PATCH",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        let errorMessage = "Failed to update cart item";
        if (errorData.non_field_errors && Array.isArray(errorData.non_field_errors)) {
            errorMessage = errorData.non_field_errors[0];
        } else if (Array.isArray(errorData.time_slot) && typeof errorData.time_slot[0] === "string") {
            // A time paused or sold out since the page loaded.
            errorMessage = errorData.time_slot[0];
        } else {
            errorMessage = errorData.message || errorMessage;
        }
        throw new Error(errorMessage);
    }

    return response.json();
}

export async function deleteCartItem(id: number): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/tour/cart/${id}`, {
        method: "DELETE",
        headers: {
            "Content-Type": "application/json",
        },
    });

    // Already gone (e.g. released by the 30-minute cart hold) counts as deleted.
    if (!response.ok && response.status !== 404) {
        const errorData = await response.json().catch(() => ({}));
        let errorMessage = "Failed to delete cart item";
        if (errorData.non_field_errors && Array.isArray(errorData.non_field_errors)) {
            errorMessage = errorData.non_field_errors[0];
        } else {
            errorMessage = errorData.message || errorMessage;
        }
        throw new Error(errorMessage);
    }
}


export async function getRecommendedTours(id: number | string): Promise<TourPlanResponse> {
    const response = await fetch(`${API_BASE_URL}/tour/plan/recomended/${id}`, {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
        },
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        let errorMessage = "Failed to fetch recommended tours";
        if (errorData.non_field_errors && Array.isArray(errorData.non_field_errors)) {
            errorMessage = errorData.non_field_errors[0];
        } else {
            errorMessage = errorData.message || errorMessage;
        }
        throw new Error(errorMessage);
    }

    return response.json();
}

export async function getBookingHistory(): Promise<any> {
    const token = typeof document !== 'undefined' ? document.cookie.split(';').find((item) => item.trim().startsWith('access_token='))?.split('=')[1] : null;
    if (!token) throw new Error("No access token found");

    const response = await fetch(`${API_BASE_URL}/tour/booking/`, {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        },
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        let errorMessage = "Failed to fetch booking history";
        if (errorData.non_field_errors && Array.isArray(errorData.non_field_errors)) {
            errorMessage = errorData.non_field_errors[0];
        } else {
            errorMessage = errorData.message || errorMessage;
        }
        throw new Error(errorMessage);
    }

    return response.json();
}

export interface TourNotice {
    id: number;
    title: string;
    description: string;
    is_active: boolean;
    created_at?: string;
    updated_at?: string;
}

export interface TourNoticeResponse {
    count: number;
    next: string | null;
    previous: string | null;
    results: TourNotice[];
}

export interface ContactMessage {
    first_name: string;
    last_name: string;
    email: string;
    phone: string;
    subject: string;
    message: string;
}

export async function getTourNotice(): Promise<TourNoticeResponse> {
    const response = await fetch(`${API_BASE_URL}/tour/notice/`, {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
        },
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        let errorMessage = "Failed to fetch tour notice";
        if (errorData.non_field_errors && Array.isArray(errorData.non_field_errors)) {
            errorMessage = errorData.non_field_errors[0];
        } else {
            errorMessage = errorData.message || errorMessage;
        }
        throw new Error(errorMessage);
    }

    return response.json();
}

export async function sendContactMessage(payload: ContactMessage): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/tour/contacts/`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        let errorMessage = "Failed to send contact message";
        if (errorData.non_field_errors && Array.isArray(errorData.non_field_errors)) {
            errorMessage = errorData.non_field_errors[0];
        } else {
            errorMessage = errorData.message || errorMessage;
        }
        throw new Error(errorMessage);
    }

    return response.json();
}

/** The booking cancel endpoint is not on the API yet (404/405). */
const CANCELLATION_UNAVAILABLE_MESSAGE = "Online cancellation is temporarily unavailable. Please contact our support team to cancel this booking.";

/** Cancel one tour of the signed-in customer's booking. A reason is mandatory. */
export async function cancelBookingItem(bookingId: number, itemId: number, reason: string): Promise<any> {
    const token = typeof document !== 'undefined' ? document.cookie.split(';').find((item) => item.trim().startsWith('access_token='))?.split('=')[1] : null;
    if (!token) throw new Error("Please sign in again to cancel this booking.");

    const response = await fetch(`${API_BASE_URL}/tour/booking/${bookingId}/cancel`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ item_id: itemId, reason }),
    });

    const data = await response.json().catch(() => null);
    if (!response.ok) {
        // An unknown URL answers 404 without a JSON body; a missing booking answers 404 with one.
        if (response.status === 405 || (response.status === 404 && typeof data?.detail !== "string")) {
            throw new Error(CANCELLATION_UNAVAILABLE_MESSAGE);
        }
        const first = (v: unknown) => (Array.isArray(v) && typeof v[0] === "string" ? v[0] : undefined);
        throw new Error(
            first(data?.non_field_errors) || first(data?.reason) || first(data?.item_id) || (typeof data?.detail === "string" ? data.detail : "") || "Failed to cancel this tour."
        );
    }
    return data;
}
