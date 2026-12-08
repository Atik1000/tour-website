// Used by the booking history page; the API applies the same rules.

/** Current wall-clock time in Rome as "YYYY-MM-DD HH:MM" (tour times are Rome local). */
function romeNow(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Rome",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")} ${get("hour")}:${get("minute")}`;
}

/** True once the tour's start time (Rome local) has passed. */
export function tourHasStarted(date: string, startTime: string, now = new Date()): boolean {
  return `${date} ${startTime.slice(0, 5)}` <= romeNow(now);
}

/** Whether the customer may cancel this tour of their booking themselves. */
export function canCustomerCancel(booking: { status: string }, item: any): boolean {
  if (booking.status !== "processing" && booking.status !== "confirmed") return false;
  if (item?.status === "cancelled") return false;
  const tour = item?.tour_plan;
  const slot = item?.time_slot;
  if (!tour || typeof tour !== "object" || !tour.free_cancellation) return false;
  const date = slot?.tour_date?.date;
  if (!date || !slot?.start_time) return false;
  return !tourHasStarted(date, slot.start_time);
}
