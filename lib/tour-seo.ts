import { API_BASE_URL } from "@/services/authService"
import type { TourPlan } from "@/services/tourService"

/**
 * A live tour, for the page's SEO tags (server only). Returns null when the
 * tour is missing or the API fails: SEO tags must never take the page down.
 */
export async function getTourSeo(id: string): Promise<TourPlan | null> {
    if (!/^\d+$/.test(id)) return null
    try {
        const response = await fetch(`${API_BASE_URL}/tour/plan/${id}`, {
            headers: { "Content-Type": "application/json" },
            next: { revalidate: 300 },
            signal: AbortSignal.timeout(5000),
        })
        if (!response.ok) return null
        const tour: TourPlan = await response.json()
        return tour?.title && tour.is_active !== false ? tour : null
    } catch (error) {
        console.error("tour-seo: could not load tour", error)
        return null
    }
}

/** Collapse whitespace and trim to a search-snippet length. */
export function metaDescription(text: string, max = 160): string {
    const clean = text.replace(/\s+/g, " ").trim()
    if (clean.length <= max) return clean
    return clean.slice(0, max - 1).replace(/\s+\S*$/, "") + "…"
}
