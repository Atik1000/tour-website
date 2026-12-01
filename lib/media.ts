import { API_BASE_URL } from "@/services/authService"

/**
 * Make a media URL from the API loadable in the browser.
 * The API sometimes returns `/media/...` (relative to the API, not this site)
 * or `http://` links, which an https page refuses to show.
 */
export function mediaUrl(file?: string | null): string {
    if (!file) return ""
    if (file.startsWith("blob:") || file.startsWith("data:")) return file
    let origin = ""
    try { origin = new URL(API_BASE_URL).origin } catch { /* no base url */ }
    if (file.startsWith("/")) return `${origin}${file}`
    const pageIsHttps = typeof window !== "undefined"
        ? window.location.protocol === "https:"
        : origin.startsWith("https:")
    if (file.startsWith("http://") && pageIsHttps) {
        return "https://" + file.slice("http://".length)
    }
    return file
}
