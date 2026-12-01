"use client"

import { useState, useEffect } from "react"
import { X, Percent } from "lucide-react"
import { getTourNotice, type TourNotice } from "@/services/tourService"

const SHOW_AGAIN_AFTER_MS = 12 * 60 * 60 * 1000

// Editing a notice changes updated_at, so an edited notice shows again.
const dismissKey = (notice: TourNotice) => `notice_dismissed_${notice.id}_${notice.updated_at ?? ""}`

export default function DiscountModal() {
  const [notice, setNotice] = useState<TourNotice | null>(null)

  useEffect(() => {
    getTourNotice()
      .then((data) => {
        const activeNotice = data.results?.find((n: TourNotice) => n.is_active)
        if (!activeNotice) return
        let lastClosed = 0
        try { lastClosed = Number(localStorage.getItem(dismissKey(activeNotice))) || 0 } catch { /* storage blocked */ }
        if (Date.now() - lastClosed > SHOW_AGAIN_AFTER_MS) setNotice(activeNotice)
      })
      .catch((error) => console.error("Failed to load notice", error))
  }, [])

  const handleClose = () => {
    if (notice) {
      try { localStorage.setItem(dismissKey(notice), Date.now().toString()) } catch { /* storage blocked */ }
    }
    setNotice(null)
  }

  if (!notice) return null

  return (
    <>
      <div className="fixed inset-0 bg-black/30 z-40 transition-opacity" onClick={handleClose} />

      {/* Modal */}
      <div className="fixed inset-0 flex items-center justify-center z-50 px-4 pointer-events-none">
        <div role="dialog" aria-modal="true" aria-labelledby="notice-title" className="bg-white rounded-lg shadow-2xl w-full max-w-md overflow-hidden pointer-events-auto">
          {/* Orange Header */}
          <div className="bg-orange-500 px-6 py-2 relative flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 justify-center">
              <div className="flex-shrink-0 pt-1">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white">
                  <Percent className="h-6 w-6 text-orange-500" />
                </div>
              </div>
              <h2 id="notice-title" className="text-xl font-bold text-white flex-1 leading-tight">
                {notice.title || "Important Notice"}
              </h2>
            </div>
            {/* Close button */}
            <button
              onClick={handleClose}
              className="flex-shrink-0 text-white hover:bg-orange-600 p-1 rounded transition"
              aria-label="Close"
            >
              <X size={24} />
            </button>
          </div>

          {/* White Body */}
          <div className="px-6 py-6 min-h-[100px] flex flex-col justify-center">
            <p className="text-lg font-semibold text-[#051036] whitespace-pre-line">{notice.description}</p>
          </div>
        </div>
      </div>
    </>
  )
}
