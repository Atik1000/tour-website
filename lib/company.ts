import { API_BASE_URL } from "@/services/authService"
import { DEFAULT_COMPANY_INFO, type SiteCompanyInfo } from "./company-info"

// How long the site keeps showing the last company info before asking the API again.
const REVALIDATE_SECONDS = 60

/** Only http(s) links may reach an href; anything else is treated as not given. */
function safeUrl(value: unknown): string {
    const v = typeof value === "string" ? value.trim() : ""
    return /^https?:\/\//i.test(v) ? v : ""
}

function text(value: unknown): string {
    return typeof value === "string" ? value.trim() : ""
}

/**
 * Company info for the public site (server only). Email and phone fall back to
 * the defaults when empty. The API being down or not having the endpoint yet
 * must never take a page down, so any failure also gives the defaults.
 */
export async function getSiteCompanyInfo(): Promise<SiteCompanyInfo> {
    try {
        const response = await fetch(`${API_BASE_URL}/tour/company-info/`, {
            headers: { "Content-Type": "application/json" },
            next: { revalidate: REVALIDATE_SECONDS },
            signal: AbortSignal.timeout(5000),
        })
        if (!response.ok) return DEFAULT_COMPANY_INFO
        const stored = await response.json()
        return {
            email: text(stored?.email) || DEFAULT_COMPANY_INFO.email,
            phone: text(stored?.phone) || DEFAULT_COMPANY_INFO.phone,
            facebook: safeUrl(stored?.facebook),
            instagram: safeUrl(stored?.instagram),
            tiktok: safeUrl(stored?.tiktok),
        }
    } catch {
        return DEFAULT_COMPANY_INFO
    }
}
