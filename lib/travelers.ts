import type { TourPlan, TourTimeSlot } from "@/services/tourService"

export type TravelerKey = "adults" | "children" | "infants" | "youths"

export interface TravelerLimit {
    show: boolean
    max: number
    // Tickets left in the time slot, or null when no slot is selected.
    available: number | null
}

export type TravelerLimits = Record<TravelerKey, TravelerLimit>

// No reservation may hold more than this many tickets of one traveler type.
export const MAX_TICKETS_PER_CATEGORY = 5

const FIELDS: Record<TravelerKey, { tourMax: keyof TourPlan; slotAvailable: keyof TourTimeSlot }> = {
    adults: { tourMax: "max_adults", slotAvailable: "available_adults" },
    children: { tourMax: "max_children", slotAvailable: "available_children" },
    infants: { tourMax: "max_infants", slotAvailable: "available_infants" },
    youths: { tourMax: "max_youth", slotAvailable: "available_youth" },
}

/**
 * How many travelers of each type can be picked.
 *
 * Ticket capacity lives on the time slot (`available_*`). The per-tour `max_*`
 * fields are optional per-booking caps and are 0 on tours where the admin never
 * set them, so 0 must not be read as "this traveler type is not offered" unless
 * the tour sets a cap for at least one other type.
 *
 * `reserved` is what the item being edited already holds in `slot`: the slot's
 * availability no longer includes those tickets, so they are added back.
 */
export function getTravelerLimits(
    tour: TourPlan,
    slot?: TourTimeSlot | null,
    reserved?: Partial<Record<TravelerKey, number>>
): TravelerLimits {
    const keys = Object.keys(FIELDS) as TravelerKey[]
    const tourMax = (key: TravelerKey) => Number(tour[FIELDS[key].tourMax]) || 0
    const tourSetsCaps = keys.some((key) => tourMax(key) > 0)

    const limits = {} as TravelerLimits
    for (const key of keys) {
        const cap = tourMax(key)
        let max = cap > 0 ? Math.min(cap, MAX_TICKETS_PER_CATEGORY) : MAX_TICKETS_PER_CATEGORY
        let available: number | null = slot ? Number(slot[FIELDS[key].slotAvailable]) : NaN
        if (Number.isFinite(available)) {
            available = Math.max(0, available + (reserved?.[key] ?? 0))
            max = Math.min(max, available)
        } else {
            available = null
        }
        limits[key] = { show: tourSetsCaps ? cap > 0 : true, max, available }
    }
    return limits
}

// Lower any count above its limit; returns `counts` itself when nothing changes.
export function clampTravelerCounts<T extends Partial<Record<TravelerKey, number>>>(
    counts: T,
    limits: TravelerLimits
): T {
    let next = counts
    for (const key of Object.keys(limits) as TravelerKey[]) {
        const value = counts[key]
        if (typeof value === "number" && value > limits[key].max) {
            next = { ...next, [key]: limits[key].max }
        }
    }
    return next
}
