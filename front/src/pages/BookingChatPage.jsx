import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import DocumentTitle from '../components/layout/DocumentTitle.jsx'
import { useI18n } from '../context/I18nContext.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useBookingChats } from '../context/BookingChatsContext.jsx'
import { getContactLeakFlags } from '../utils/platformContactHints'
import { trackWanderEvent } from '../utils/analytics'

/**
 * @param {{ mode: 'traveler' | 'organizer' }} props
 */
export default function BookingChatPage({ mode }) {
  const { threadId } = useParams()
  const navigate = useNavigate()
  const { t, lang } = useI18n()
  const bc = t.bookingChat
  const { user } = useAuth()
  const { getThread, appendMessage, markTourCompleted, setDealStatus } = useBookingChats()
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const bottomRef = useRef(null)
  const listRef = useRef(null)

  const thread = threadId ? getThread(threadId) : null

  const uem = user?.email?.trim().toLowerCase() || ''
  const canAccess =
    thread &&
    user &&
    (mode === 'traveler'
      ? user.role === 'traveler' && thread.travelerEmail === uem
      : user.role === 'organizer' && thread.organizerEmail === uem)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [thread?.messages?.length])

  const send = useCallback(() => {
    const text = draft.trim()
    if (!text || !thread || !user || sending) return
    const flags = getContactLeakFlags(text)
    if (flags.hasPhone || flags.hasMessengerOrEmail) {
      const ok = window.confirm(bc.contactLeakConfirm)
      void trackWanderEvent('wander_chat_contact_hint', {
        mode,
        hasPhone: flags.hasPhone,
        hasMessengerOrEmail: flags.hasMessengerOrEmail,
        proceed: ok,
      })
      if (!ok) return
    }
    setSending(true)
    const from = mode === 'traveler' ? 'traveler' : 'organizer'
    appendMessage(thread.id, from, text)
    setDraft('')
    window.setTimeout(() => setSending(false), 180)
  }, [draft, thread, user, sending, mode, appendMessage, bc.contactLeakConfirm])

  const numLocale = lang === 'en' ? 'en-GB' : 'ru-RU'

  function formatTime(iso) {
    try {
      return new Date(iso).toLocaleString(
        lang === 'en' ? 'en-GB' : lang === 'ky' ? 'ky-KG' : 'ru-RU',
        { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }
      )
    } catch {
      return iso
    }
  }

  function messageLabel(from) {
    if (from === 'system') return bc.labelSystem
    if (from === 'traveler') return bc.labelTraveler
    return bc.labelOrganizer
  }

  function messageText(m) {
    if (m.text === '__BOOKING_REQUEST__') return bc.systemBooking
    return m.text
  }

  if (!user) {
    return (
      <div className="wa-page max-w-lg text-center">
        <p className="text-slate-400">{bc.needLogin}</p>
        <Link to="/catalog" className="mt-4 inline-block text-teal-400 hover:underline">
          {bc.toCatalog}
        </Link>
      </div>
    )
  }

  if (!thread || !canAccess) {
    return (
      <div className="wa-page max-w-lg text-center">
        <h1 className="wa-h1">{bc.notFound}</h1>
        <Link to={mode === 'traveler' ? '/chats' : '/organizer/messages'} className="mt-4 inline-block text-teal-400 hover:underline">
          {bc.toList}
        </Link>
      </div>
    )
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <DocumentTitle title={`${bc.docTitlePrefix}: ${thread.tourTitle}`} description={bc.docDesc} />
      <div className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col px-3 py-4 sm:px-6 sm:py-8">
        <div className="mb-3 flex flex-col gap-3 sm:mb-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="min-w-0">
            <button
              type="button"
              onClick={() => navigate(mode === 'traveler' ? '/chats' : '/organizer/messages')}
              className="inline-flex min-h-10 items-center text-sm font-medium text-slate-400 hover:text-slate-200"
            >
              ← {bc.back}
            </button>
            <h1 className="mt-1 line-clamp-2 font-display text-lg font-bold text-white sm:text-xl">{thread.tourTitle}</h1>
            <p className="mt-1 text-xs text-slate-500 sm:text-sm">
              {mode === 'traveler' ? bc.youTraveler : bc.youOrganizer}
            </p>
          </div>
          <Link
            to={`/tours/${thread.tourSlug}`}
            className="wa-btn-ghost min-h-11 w-full shrink-0 justify-center text-xs sm:w-auto sm:min-w-[8rem]"
          >
            {bc.openTour}
          </Link>
        </div>

        {thread.tourCompleted ? (
          <p className="mb-3 rounded-lg border border-teal-500/30 bg-teal-950/25 px-3 py-2 text-xs text-teal-100/90">{bc.tourMarkedDone}</p>
        ) : null}

        {thread.quotedAmountKgs != null || thread.travelersCount != null || thread.dealStatus ? (
          <div className="mb-3 rounded-xl border border-white/10 bg-slate-900/60 px-3 py-2.5 text-xs text-slate-300 sm:text-sm">
            <p className="font-medium text-slate-200">{bc.dealBlockTitle}</p>
            {thread.quotedAmountKgs != null ? (
              <p>
                {bc.dealAmount}: {thread.quotedAmountKgs.toLocaleString(numLocale)} {bc.kgs}
              </p>
            ) : null}
            {thread.travelersCount != null ? (
              <p>
                {bc.dealPeople}: {thread.travelersCount}
              </p>
            ) : null}
            <p className="mt-1 text-slate-400">
              {bc.dealStatusLabel}{' '}
              <span className="text-emerald-200/90">
                {thread.dealStatus === 'confirmed'
                  ? bc.statusConfirmed
                  : thread.dealStatus === 'cancelled'
                    ? bc.statusCancelled
                    : bc.statusPending}
              </span>
            </p>
          </div>
        ) : null}

        {mode === 'organizer' && !thread.tourCompleted ? (
          <div className="mb-3 flex flex-wrap gap-2">
            <span className="w-full text-[10px] font-medium uppercase tracking-wide text-slate-500">{bc.setStatus}</span>
            {thread.dealStatus !== 'pending' ? (
              <button
                type="button"
                onClick={() => setDealStatus(thread.id, 'pending')}
                className="rounded-lg border border-slate-600 bg-slate-900/80 px-3 py-1.5 text-xs text-slate-200"
              >
                {bc.setPending}
              </button>
            ) : null}
            {thread.dealStatus !== 'confirmed' ? (
              <button
                type="button"
                onClick={() => setDealStatus(thread.id, 'confirmed')}
                className="rounded-lg border border-emerald-500/40 bg-emerald-950/30 px-3 py-1.5 text-xs text-emerald-100"
              >
                {bc.setConfirmed}
              </button>
            ) : null}
            {thread.dealStatus !== 'cancelled' ? (
              <button
                type="button"
                onClick={() => setDealStatus(thread.id, 'cancelled')}
                className="rounded-lg border border-amber-500/30 bg-amber-950/20 px-3 py-1.5 text-xs text-amber-100"
              >
                {bc.setCancelled}
              </button>
            ) : null}
          </div>
        ) : null}

        {mode === 'organizer' && !thread.tourCompleted ? (
          <button
            type="button"
            onClick={() => markTourCompleted(thread.id)}
            className="mb-4 self-start rounded-xl border border-amber-500/35 bg-amber-950/25 px-4 py-2 text-xs font-medium text-amber-100 transition hover:bg-amber-950/40"
          >
            {bc.markCompleted}
          </button>
        ) : null}

        <div
          ref={listRef}
          className="min-h-[12rem] flex-1 space-y-3 overflow-y-auto rounded-2xl border border-white/10 bg-slate-950/50 p-3 sm:min-h-0 sm:p-5"
        >
          {thread.messages.length === 0 ? (
            <p className="text-center text-sm text-slate-500">{bc.empty}</p>
          ) : (
            thread.messages.map((m) => {
              const isSelf =
                (mode === 'traveler' && m.from === 'traveler') || (mode === 'organizer' && m.from === 'organizer')
              const isSystem = m.from === 'system'
              return (
                <div
                  key={m.id}
                  className={`flex ${isSelf ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${
                      isSystem
                        ? 'border border-slate-600/50 bg-slate-900/80 text-slate-400'
                        : isSelf
                          ? 'bg-gradient-to-r from-indigo-600/90 to-teal-600/80 text-white'
                          : 'border border-white/10 bg-slate-900/90 text-slate-200'
                    }`}
                  >
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                      {messageLabel(m.from)}
                    </p>
                    <p className="mt-1 whitespace-pre-wrap leading-relaxed">{messageText(m)}</p>
                    <time className="mt-2 block text-[10px] text-slate-500" dateTime={m.at}>
                      {formatTime(m.at)}
                    </time>
                  </div>
                </div>
              )
            })
          )}
          <div ref={bottomRef} />
        </div>

        <div
          className="sticky bottom-0 z-10 mt-3 border-t border-white/10 bg-wa-base/95 pt-3 backdrop-blur-md sm:mt-4 sm:pt-4"
          style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom, 0px))' }}
        >
          <p className="mb-2 text-[10px] leading-relaxed text-slate-500">{bc.chatCommissionHint}</p>
          <div className="flex gap-2">
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  send()
                }
              }}
              rows={2}
              placeholder={bc.inputPh}
              className="wa-input min-h-[3rem] flex-1 resize-none py-3"
              disabled={sending}
            />
            <button
              type="button"
              onClick={send}
              disabled={sending || !draft.trim()}
              className="wa-btn-primary min-h-[3rem] shrink-0 self-end px-5 py-3"
            >
              {sending ? bc.sending : bc.send}
            </button>
          </div>
          <p className="mt-2 text-[10px] text-slate-600">{bc.enterHint}</p>
        </div>
      </div>
    </div>
  )
}
