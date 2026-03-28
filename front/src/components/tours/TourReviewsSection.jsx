import { useState } from 'react'
import { useI18n } from '../../context/I18nContext.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { useTourReviews } from '../../context/TourReviewsContext.jsx'
import { useBookingChats } from '../../context/BookingChatsContext.jsx'
import StarRating from '../organizers/StarRating.jsx'
import InteractiveStarPicker from './InteractiveStarPicker.jsx'

function formatDate(iso, locale) {
  try {
    return new Date(iso).toLocaleDateString(locale === 'en' ? 'en-GB' : locale === 'ky' ? 'ky-KG' : 'ru-RU', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  } catch {
    return iso
  }
}

/**
 * @param {{ tourSlug: string }} props
 */
export default function TourReviewsSection({ tourSlug }) {
  const { t, lang } = useI18n()
  const r = t.tourReviews
  const { isLoggedIn, user } = useAuth()
  const { getForTour, getAverage, hasUserReview, addReview } = useTourReviews()
  const { canTravelerReviewTour } = useBookingChats()

  const [rating, setRating] = useState(0)
  const [text, setText] = useState('')
  const [formError, setFormError] = useState('')
  const [submitOk, setSubmitOk] = useState(false)

  const list = getForTour(tourSlug)
  const avg = getAverage(tourSlug)
  const isTraveler = isLoggedIn && user?.role === 'traveler'
  const canReview =
    isTraveler && canTravelerReviewTour(user.email, tourSlug) && !hasUserReview(tourSlug, user.email)

  function handleSubmit(e) {
    e.preventDefault()
    setFormError('')
    setSubmitOk(false)
    if (!rating || rating < 1 || rating > 5) {
      setFormError(r.errRating)
      return
    }
    const trimmed = text.trim()
    if (!trimmed) {
      setFormError(r.errText)
      return
    }
    const res = addReview(tourSlug, user.email, user.name, rating, trimmed)
    if (!res.ok) {
      setFormError(res.error === 'duplicate' ? r.errDuplicate : r.errGeneric)
      return
    }
    setSubmitOk(true)
    setRating(0)
    setText('')
    window.setTimeout(() => setSubmitOk(false), 2500)
  }

  return (
    <section className="mt-10 border-t border-white/10 pt-10">
      <h2 className="font-display text-lg font-semibold text-white">{r.sectionTitle}</h2>
      <p className="mt-2 text-sm text-slate-500">{r.sectionLead}</p>

      <div className="mt-6 flex flex-wrap items-center gap-4">
        {avg != null ? (
          <>
            <StarRating value={avg} size="md" />
            <span className="text-sm text-slate-400">
              {r.basedOn} {list.length} {list.length === 1 ? r.reviewOne : r.reviewMany}
            </span>
          </>
        ) : (
          <p className="text-sm text-slate-500">{r.noReviewsYet}</p>
        )}
      </div>

      {canReview ? (
        <form onSubmit={handleSubmit} className="mt-8 rounded-2xl border border-white/10 bg-slate-950/50 p-5 sm:p-6">
          <h3 className="text-sm font-semibold text-white">{r.formTitle}</h3>
          <p className="mt-1 text-xs text-slate-500">{r.formHint}</p>
          <div className="mt-4">
            <InteractiveStarPicker value={rating} onChange={setRating} label={r.ratingLabel} />
          </div>
          <label className="wa-label mt-4" htmlFor="wa-review-text">
            {r.commentLabel}
          </label>
          <textarea
            id="wa-review-text"
            rows={4}
            value={text}
            onChange={(e) => {
              setText(e.target.value)
              setFormError('')
            }}
            className="wa-input resize-y py-3"
            placeholder={r.commentPh}
          />
          {formError ? <p className="wa-field-error">{formError}</p> : null}
          {submitOk ? <p className="mt-2 text-sm text-teal-300/90">{r.saved}</p> : null}
          <button type="submit" className="wa-btn-primary mt-4">
            {r.submit}
          </button>
        </form>
      ) : null}

      {!isLoggedIn ? (
        <p className="mt-6 text-sm text-slate-500">{r.loginToReview}</p>
      ) : null}
      {isTraveler && !canReview && !hasUserReview(tourSlug, user.email) ? (
        <p className="mt-6 rounded-xl border border-amber-500/25 bg-amber-950/20 px-4 py-3 text-sm text-amber-100/85">
          {r.needCompleted}
        </p>
      ) : null}
      {isTraveler && hasUserReview(tourSlug, user.email) && !canReview ? (
        <p className="mt-6 text-sm text-slate-500">{r.alreadyReviewed}</p>
      ) : null}

      <ul className="mt-8 space-y-4">
        {list.map((rev) => (
          <li key={rev.id} className="rounded-xl border border-white/10 bg-slate-950/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium text-slate-200">{rev.authorName}</span>
              <time className="text-xs text-slate-500" dateTime={rev.createdAt}>
                {formatDate(rev.createdAt, lang)}
              </time>
            </div>
            <div className="mt-2">
              <StarRating value={rev.rating} showNumeric size="sm" />
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">{rev.text}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
