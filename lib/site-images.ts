import { API_BASE_URL } from "@/services/authService"
import { mediaUrl } from "@/lib/media"

export interface HomepageImages {
    /** Hero background; "" = the built-in picture. */
    hero: string
    /** Picture that replaces the CTA video; "" = keep the video. */
    cta: string
}

const NONE: HomepageImages = { hero: "", cta: "" }

/**
 * Hero and CTA images chosen in the admin (Settings → Homepage Images).
 * Reads the public `GET /tour/site-images/` endpoint. Any failure (endpoint not
 * deployed yet, timeout, bad JSON) falls back to the defaults, so the homepage
 * always renders.
 */
export async function getHomepageImages(): Promise<HomepageImages> {
    try {
        const response = await fetch(`${API_BASE_URL}/tour/site-images/`, {
            next: { revalidate: 60 },
            signal: AbortSignal.timeout(3000),
        })
        if (!response.ok) return NONE
        const data = await response.json()
        const pick = (v: unknown) => (typeof v === "string" && v.trim() ? mediaUrl(v.trim()) : "")
        return { hero: pick(data?.hero_image), cta: pick(data?.cta_image) }
    } catch {
        return NONE
    }
}
