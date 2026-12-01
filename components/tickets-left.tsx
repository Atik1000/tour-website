// Remaining tickets for one traveler type in the selected time slot.
export function TicketsLeft({ available }: { available: number | null }) {
    if (available === null) return null
    return available > 0 ? (
        <span className="ml-2 text-xs font-medium text-orange-600">{available} left</span>
    ) : (
        <span className="ml-2 text-xs font-medium text-red-600">Sold out</span>
    )
}
