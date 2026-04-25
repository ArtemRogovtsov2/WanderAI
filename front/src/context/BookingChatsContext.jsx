import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useAuth } from './AuthContext.jsx'
import { trackWanderEvent } from '../utils/analytics'
import {
  getThreads,
  postOpenThread,
  postThreadMessage,
  patchThread,
} from '../api/wanderaiClient.js'

/** @typedef {import('../types/tourTypes').BookingThread} BookingThread */
/** @typedef {import('../types/tourTypes').DealStatus} DealStatus */

const STORAGE_KEY = 'wanderai_booking_threads_v1'

function genId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

/** @param {unknown} t */
function normalizeThread(t) {
  if (!t || typeof t !== 'object') return t
  const o = /** @type {Record<string, unknown>} */ (t)
  if (!Array.isArray(o.messages)) o.messages = []
  const ds = o.dealStatus
  const statusOk = ds === 'pending' || ds === 'confirmed' || ds === 'cancelled'
  if (!statusOk) o.dealStatus = 'pending'
  if (o.quotedAmountKgs != null) {
    const n = Number(o.quotedAmountKgs)
    o.quotedAmountKgs = Number.isFinite(n) && n >= 0 ? n : undefined
  } else o.quotedAmountKgs = undefined
  if (o.travelersCount != null) {
    const n = Math.floor(Number(o.travelersCount))
    o.travelersCount = n >= 1 ? n : undefined
  } else o.travelersCount = undefined
  return t
}

function readThreads() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const a = JSON.parse(raw)
    if (!Array.isArray(a)) return []
    return a.map((x) => normalizeThread(x))
  } catch {
    return []
  }
}

function normalizeEmail(e) {
  return String(e || '').trim().toLowerCase()
}

const BookingChatsContext = createContext(null)

export function BookingChatsProvider({ children }) {
  const { useWanderBackend: wb, user } = useAuth()
  const [threads, setThreads] = useState(() => (wb ? [] : readThreads()))

  useEffect(() => {
    if (wb) return
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(threads))
    } catch {
      /* ignore */
    }
  }, [threads, wb])

  useEffect(() => {
    if (!wb || !user?.email) return
    let c = false
    void (async () => {
      try {
        const { threads: list } = await getThreads()
        if (c) return
        setThreads((list || []).map((x) => normalizeThread(x)).filter(Boolean))
      } catch {
        if (!c) setThreads([])
      }
    })()
    return () => {
      c = true
    }
  }, [wb, user?.email])

  const getThread = useCallback((id) => threads.find((t) => t.id === id) ?? null, [threads])

  const findThread = useCallback(
    (tourSlug, travelerEmail) => {
      const te = normalizeEmail(travelerEmail)
      return threads.find((t) => t.tourSlug === tourSlug && normalizeEmail(t.travelerEmail) === te) ?? null
    },
    [threads]
  )

  const appendMessage = useCallback(
    (threadId, from, text) => {
      const trimmed = String(text || '').trim()
      if (!trimmed || !threadId) return
      if (wb) {
        void (async () => {
          try {
            const { thread } = await postThreadMessage(
              threadId,
              from === 'organizer' || from === 'system' ? from : 'traveler',
              trimmed
            )
            if (thread) {
              setThreads((prev) =>
                prev.map((t) => (t.id === threadId ? /** @type {import('../types/tourTypes').BookingThread} */ (normalizeThread(thread)) : t))
              )
            }
            trackWanderEvent('wander_message_sent', { threadId, from, len: trimmed.length })
          } catch {
            setThreads((prev) => {
              const msg = { id: genId('m'), from, text: trimmed, at: new Date().toISOString() }
              return prev.map((t) =>
                t.id === threadId ? { ...t, messages: [...t.messages, msg], updatedAt: msg.at } : t
              )
            })
            trackWanderEvent('wander_message_sent', { threadId, from, len: trimmed.length })
          }
        })()
        return
      }
      const msg = { id: genId('m'), from, text: trimmed, at: new Date().toISOString() }
      setThreads((prev) =>
        prev.map((t) =>
          t.id === threadId ? { ...t, messages: [...t.messages, msg], updatedAt: msg.at } : t
        )
      )
      trackWanderEvent('wander_message_sent', { threadId, from, len: trimmed.length })
    },
    [wb]
  )

  const setDealStatus = useCallback(
    (threadId, status) => {
      if (!['pending', 'confirmed', 'cancelled'].includes(status)) return
      if (wb) {
        void (async () => {
          try {
            const { thread } = await patchThread(threadId, { dealStatus: status })
            if (thread) {
              setThreads((prev) =>
                prev.map((t) => (t.id === threadId ? /** @type {import('../types/tourTypes').BookingThread} */ (normalizeThread(thread)) : t))
              )
            }
            trackWanderEvent('wander_deal_status', { threadId, status })
          } catch {
            const at = new Date().toISOString()
            setThreads((prev) =>
              prev.map((t) =>
                t.id === threadId
                  ? { ...t, dealStatus: /** @type {import('../types/tourTypes').DealStatus} */ (status), updatedAt: at }
                  : t
              )
            )
            trackWanderEvent('wander_deal_status', { threadId, status })
          }
        })()
        return
      }
      const at = new Date().toISOString()
      setThreads((prev) =>
        prev.map((t) => (t.id === threadId ? { ...t, dealStatus: /** @type {DealStatus} */ (status), updatedAt: at } : t))
      )
      trackWanderEvent('wander_deal_status', { threadId, status })
    },
    [wb]
  )

  const updateThreadDealMeta = useCallback(
    (threadId, deal) => {
      if (wb) {
        const p = {
          quotedAmountKgs: deal.quotedAmountKgs,
          travelersCount: deal.travelersCount,
        }
        void (async () => {
          try {
            const { thread } = await patchThread(threadId, p)
            if (thread) {
              setThreads((prev) =>
                prev.map((t) => (t.id === threadId ? /** @type {import('../types/tourTypes').BookingThread} */ (normalizeThread(thread)) : t))
              )
            }
          } catch {
            const at = new Date().toISOString()
            setThreads((prev) =>
              prev.map((t) => {
                if (t.id !== threadId) return t
                const next = { ...t, updatedAt: at }
                if (deal.quotedAmountKgs != null) {
                  const n = Number(deal.quotedAmountKgs)
                  next.quotedAmountKgs = Number.isFinite(n) && n >= 0 ? n : undefined
                }
                if (deal.travelersCount != null) {
                  const n = Math.floor(Number(deal.travelersCount))
                  next.travelersCount = n >= 1 ? n : undefined
                }
                return next
              })
            )
          }
        })()
        return
      }
      const at = new Date().toISOString()
      setThreads((prev) =>
        prev.map((t) => {
          if (t.id !== threadId) return t
          const next = { ...t, updatedAt: at }
          if (deal.quotedAmountKgs != null) {
            const n = Number(deal.quotedAmountKgs)
            next.quotedAmountKgs = Number.isFinite(n) && n >= 0 ? n : undefined
          }
          if (deal.travelersCount != null) {
            const n = Math.floor(Number(deal.travelersCount))
            next.travelersCount = n >= 1 ? n : undefined
          }
          return next
        })
      )
    },
    [wb]
  )

  /**
   * @param {import('../types/tourTypes').TourItem} tour
   * @param {{ email: string, name: string }} traveler
   * @param {{ organizerEmail: string, organizerId: string }} orgContact
   * @param {{ kind: 'booking' | 'inquiry', initialMessage?: string, deal?: { quotedAmountKgs?: number, travelersCount?: number } }} options
   * @returns {Promise<BookingThread | null>}
   */
  const openThread = useCallback(
    async (tour, traveler, orgContact, options) => {
      const te = normalizeEmail(traveler.email)
      const orgEm = normalizeEmail(orgContact.organizerEmail)
      if (!tour?.slug || !te || !orgEm) return null

      if (wb) {
        try {
          const { thread } = await postOpenThread({
            tour: /** @type {Record<string, unknown>} */ (tour),
            travelerName: traveler.name || te,
            organizerEmail: orgEm,
            organizerId: orgContact.organizerId,
            kind: options.kind,
            initialMessage: options.initialMessage,
            deal: options.deal,
          })
          const n = thread ? /** @type {BookingThread} */ (normalizeThread(thread)) : null
          if (n) {
            setThreads((prev) => {
              const ex = prev.find((x) => x.id === n.id)
              if (ex) return prev.map((x) => (x.id === n.id ? n : x))
              return [n, ...prev]
            })
            trackWanderEvent('wander_thread_opened', {
              threadId: n.id,
              kind: options.kind,
              tourSlug: tour?.slug,
              hasQuote: options.deal?.quotedAmountKgs != null || options.deal?.travelersCount != null,
            })
            return n
          }
        } catch {
          return null
        }
        return null
      }

      /** @type {BookingThread | null} */
      let out = null
      setThreads((prev) => {
        const existing = prev.find((t) => t.tourSlug === tour.slug && normalizeEmail(t.travelerEmail) === te)
        if (existing) {
          out = existing
          const extra = options.initialMessage?.trim()
          if (extra) {
            const msg = { id: genId('m'), from: 'traveler', text: extra, at: new Date().toISOString() }
            return prev.map((t) => (t.id === existing.id ? { ...t, messages: [...t.messages, msg], updatedAt: msg.at } : t))
          }
          return prev
        }
        const now = new Date().toISOString()
        const messages = []
        if (options.kind === 'booking') {
          messages.push({ id: genId('m'), from: 'system', text: '__BOOKING_REQUEST__', at: now })
        }
        if (options.initialMessage?.trim()) {
          messages.push({ id: genId('m'), from: 'traveler', text: options.initialMessage.trim(), at: now })
        }
        const deal = options.deal
        const quoted =
          deal?.quotedAmountKgs != null && Number.isFinite(Number(deal.quotedAmountKgs)) && deal.quotedAmountKgs >= 0
            ? Number(deal.quotedAmountKgs)
            : undefined
        const tcount = deal?.travelersCount != null ? Math.max(1, Math.floor(Number(deal.travelersCount))) : undefined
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
          dealStatus: /** @type {import('../types/tourTypes').DealStatus} */ ('pending'),
          quotedAmountKgs: quoted,
          travelersCount: tcount,
          createdAt: now,
          updatedAt: now,
        }
        out = created
        return [created, ...prev]
      })
      if (out) {
        trackWanderEvent('wander_thread_opened', {
          threadId: out.id,
          kind: options.kind,
          tourSlug: tour?.slug,
          hasQuote: options.deal?.quotedAmountKgs != null || options.deal?.travelersCount != null,
        })
      }
      return out
    },
    [wb]
  )

  const markTourCompleted = useCallback(
    (threadId) => {
      if (wb) {
        void (async () => {
          try {
            const { thread } = await patchThread(threadId, { tourCompleted: true })
            if (thread) {
              setThreads((prev) =>
                prev.map((t) => (t.id === threadId ? /** @type {import('../types/tourTypes').BookingThread} */ (normalizeThread(thread)) : t))
              )
            }
          } catch {
            const at = new Date().toISOString()
            setThreads((prev) =>
              prev.map((t) => (t.id === threadId ? { ...t, tourCompleted: true, updatedAt: at } : t))
            )
          }
        })()
        return
      }
      const at = new Date().toISOString()
      setThreads((prev) => prev.map((t) => (t.id === threadId ? { ...t, tourCompleted: true, updatedAt: at } : t)))
    },
    [wb]
  )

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
      setDealStatus,
      updateThreadDealMeta,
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
      setDealStatus,
      updateThreadDealMeta,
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
