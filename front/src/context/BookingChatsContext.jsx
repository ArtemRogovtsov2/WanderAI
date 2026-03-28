import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

/** @typedef {import('../types/tourTypes').BookingThread} BookingThread */

const STORAGE_KEY = 'wanderai_booking_threads_v1'

function genId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

function readThreads() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const a = JSON.parse(raw)
    return Array.isArray(a) ? a : []
  } catch {
    return []
  }
}

function normalizeEmail(e) {
  return String(e || '').trim().toLowerCase()
}

const BookingChatsContext = createContext(null)

export function BookingChatsProvider({ children }) {
  const [threads, setThreads] = useState(() => readThreads())

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(threads))
    } catch {
      /* ignore */
    }
  }, [threads])

  const getThread = useCallback((id) => threads.find((t) => t.id === id) ?? null, [threads])

  const findThread = useCallback(
    (tourSlug, travelerEmail) => {
      const te = normalizeEmail(travelerEmail)
      return threads.find((t) => t.tourSlug === tourSlug && normalizeEmail(t.travelerEmail) === te) ?? null
    },
    [threads]
  )

  const appendMessage = useCallback((threadId, from, text) => {
    const trimmed = String(text || '').trim()
    if (!trimmed || !threadId) return
    const msg = { id: genId('m'), from, text: trimmed, at: new Date().toISOString() }
    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId ? { ...t, messages: [...t.messages, msg], updatedAt: msg.at } : t
      )
    )
  }, [])

  /**
   * @param {import('../types/tourTypes').TourItem} tour
   * @param {{ email: string, name: string }} traveler
   * @param {{ organizerEmail: string, organizerId: string }} orgContact
   * @param {{ kind: 'booking' | 'inquiry', initialMessage?: string }} options
   * @returns {BookingThread | null}
   */
  const openThread = useCallback((tour, traveler, orgContact, options) => {
    const te = normalizeEmail(traveler.email)
    const orgEm = normalizeEmail(orgContact.organizerEmail)
    if (!tour?.slug || !te || !orgEm) return null

    /** @type {BookingThread | null} */
    let out = null

    setThreads((prev) => {
      const existing = prev.find((t) => t.tourSlug === tour.slug && normalizeEmail(t.travelerEmail) === te)
      if (existing) {
        out = existing
        const extra = options.initialMessage?.trim()
        if (extra) {
          const msg = { id: genId('m'), from: 'traveler', text: extra, at: new Date().toISOString() }
          return prev.map((t) =>
            t.id === existing.id ? { ...t, messages: [...t.messages, msg], updatedAt: msg.at } : t
          )
        }
        return prev
      }

      const now = new Date().toISOString()
      const messages = []
      if (options.kind === 'booking') {
        messages.push({
          id: genId('m'),
          from: 'system',
          text: '__BOOKING_REQUEST__',
          at: now,
        })
      }
      if (options.initialMessage?.trim()) {
        messages.push({
          id: genId('m'),
          from: 'traveler',
          text: options.initialMessage.trim(),
          at: now,
        })
      }
      const created = {
        id: genId('th'),
        tourSlug: tour.slug,
        tourTitle: tour.title,
        organizerId: orgContact.organizerId,
        organizerEmail: orgEm,
        travelerEmail: te,
        travelerName: traveler.name || te.split('@')[0],
        messages,
        tourCompleted: false,
        createdAt: now,
        updatedAt: now,
      }
      out = created
      return [created, ...prev]
    })

    return out
  }, [])

  const markTourCompleted = useCallback((threadId) => {
    const at = new Date().toISOString()
    setThreads((prev) =>
      prev.map((t) => (t.id === threadId ? { ...t, tourCompleted: true, updatedAt: at } : t))
    )
  }, [])

  const listForTraveler = useCallback(
    (email) => {
      const te = normalizeEmail(email)
      return threads.filter((t) => normalizeEmail(t.travelerEmail) === te).sort(sortByUpdated)
    },
    [threads]
  )

  const listForOrganizer = useCallback(
    (email) => {
      const oe = normalizeEmail(email)
      return threads.filter((t) => t.organizerEmail === oe).sort(sortByUpdated)
    },
    [threads]
  )

  const canTravelerReviewTour = useCallback(
    (travelerEmail, tourSlug) => {
      const te = normalizeEmail(travelerEmail)
      return threads.some(
        (t) => t.tourSlug === tourSlug && normalizeEmail(t.travelerEmail) === te && t.tourCompleted
      )
    },
    [threads]
  )

  const value = useMemo(
    () => ({
      threads,
      getThread,
      findThread,
      openThread,
      appendMessage,
      markTourCompleted,
      listForTraveler,
      listForOrganizer,
      canTravelerReviewTour,
    }),
    [
      threads,
      getThread,
      findThread,
      openThread,
      appendMessage,
      markTourCompleted,
      listForTraveler,
      listForOrganizer,
      canTravelerReviewTour,
    ]
  )

  return <BookingChatsContext.Provider value={value}>{children}</BookingChatsContext.Provider>
}

function sortByUpdated(a, b) {
  return String(b.updatedAt).localeCompare(String(a.updatedAt))
}

export function useBookingChats() {
  const ctx = useContext(BookingChatsContext)
  if (!ctx) throw new Error('useBookingChats must be used within BookingChatsProvider')
  return ctx
}
