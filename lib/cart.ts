import { deleteCartItem, type CartItem, type CartResponse } from "@/services/tourService"

// Cart items hold their tickets for 30 minutes; the backend then deletes them.
export const CART_HOLD_MS = 30 * 60 * 1000

export function getStoredCartIds(): number[] {
    const cartIdsStr = localStorage.getItem('cartItemId')
    if (!cartIdsStr) return []
    return cartIdsStr.split(',').map(id => parseInt(id.trim(), 10)).filter(n => !isNaN(n))
}

export function setStoredCartIds(ids: number[]) {
    if (ids.length > 0) {
        localStorage.setItem('cartItemId', ids.join(','))
    } else {
        localStorage.removeItem('cartItemId')
    }
}

export function cartItemExpiresAt(item: Pick<CartItem, 'created_at' | 'expires_at'>): number {
    if (item.expires_at) {
        const t = new Date(item.expires_at).getTime()
        if (!isNaN(t)) return t
    }
    return new Date(item.created_at).getTime() + CART_HOLD_MS
}

export function isCartItemExpired(item: Pick<CartItem, 'created_at' | 'expires_at'>, now = Date.now()): boolean {
    return cartItemExpiresAt(item) <= now
}

export function formatCountdown(ms: number): string {
    const totalSeconds = Math.max(0, Math.ceil(ms / 1000))
    const minutes = Math.floor(totalSeconds / 60)
    const seconds = totalSeconds % 60
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

// Drop the given items from the stored cart and free their tickets.
export async function releaseCartItems(ids: number[]) {
    if (ids.length === 0) return
    setStoredCartIds(getStoredCartIds().filter(id => !ids.includes(id)))
    await Promise.all(ids.map(id => deleteCartItem(id).catch(error => {
        console.error("Failed to release cart item", id, error)
    })))
}

/**
 * Split a cart response into items still on hold and ids to release: ids the
 * API no longer returns (the backend deleted them) and items past their hold.
 * Missing ids are only trusted when the response holds every item (no next page).
 */
export function splitExpiredCartItems(requestedIds: number[], response: CartResponse, now = Date.now()) {
    const returnedIds = response.results.map(item => item.id)
    const missing = response.next ? [] : requestedIds.filter(id => !returnedIds.includes(id))
    const expired = response.results.filter(item => isCartItemExpired(item, now)).map(item => item.id)
    const live = response.results.filter(item => !isCartItemExpired(item, now))
    return { live, missing, expired }
}
