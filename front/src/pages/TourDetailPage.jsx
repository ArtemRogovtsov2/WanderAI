import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useOutletContext, useParams } from 'react-router-dom'
import DocumentTitle from '../components/layout/DocumentTitle.jsx'
import { seoTourDetail } from '../content/seoCopy.js'
import { getOrganizerContactForTour, resolveTourOrganizer } from '../data/toursSeed.js'
import { useI18n } from '../context/I18nContext.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useFavorites } from '../context/FavoritesContext.jsx'
import { useCatalogTours } from '../context/CatalogToursContext.jsx'
import { useBookingChats } from '../context/BookingChatsContext.jsx'
import StarRating from '../components/organizers/StarRating.jsx'
import TourReviewsSection from '../components/tours/TourReviewsSection.jsx'
import TourRoadRouteSection from '../components/tours/TourRoadRouteSection.jsx'
import { trackWanderEvent } from '../utils/analytics'
import { digitsOnly } from '../utils/numericInput'

/** Локальные поля заявки; `key` по slug сбрасывает state при смене карточки. */
function TravelerBookingAmounts({ priceFrom, td, onValuesChange }) {
  const [amount, setAmount] = useState(() => digitsOnly(String(priceFrom ?? '')))
  const [people, setPeople] = useState('')

  useEffect(() => {
    onValuesChange({ amount, people })
  }, [amount, people, onValuesChange])

  return (
    <div className="mt-8 rounded-2xl border border-teal-500/20 bg-slate-950/50 p-4 sm:p-5">
      <h3 className="text-sm font-semibold text-white">{td.bookingMetaTitle}</h3>
      <p className="mt-1.5 text-xs text-slate-500">{td.bookingMetaHint}</p>
      <p className="mt-2 text-xs text-slate-400">{td.bookingPlatformHint}</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div>
          <label className="wa-label" htmlFor="wa-bk-amount">
            {td.bookingMetaAmount}
          </label>
          <input
            id="wa-bk-amount"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={amount}
            onChange={(e) => setAmount(digitsOnly(e.target.value))}
            placeholder={String(priceFrom)}
            className="wa-input"
          />
        </div>
        <div>
          <label className="wa-label" htmlFor="wa-bk-people">
            {td.bookingMetaPeople}
          </label>
          <input
            id="wa-bk-people"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={people}
            onChange={(e) => setPeople(digitsOnly(e.target.value))}
            placeholder="2"
            className="wa-input"
          />
        </div>
      </div>
      <p className="mt-3 text-xs text-slate-500">
        {td.fintechMvp}{' '}
        <Link to="/safe-deal" className="text-violet-300 hover:underline">
          {td.safeDealLink}
        </Link>
      </p>
    </div>
  )
}

export default function TourDetailPage() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const { setAuthView } = useOutletContext() || {}
  const { t } = useI18n()
  const { isLoggedIn, user } = useAuth()
  const { toggle, has } = useFavorites()
  const { getTourBySlug } = useCatalogTours()
  const { openThread } = useBookingChats()
  const tc = t.tourCard
  const td = t.tourDetailPage
  const rr = t.tourRoadRoute
  const tour = slug ? getTourBySlug(slug) : null
  const org = tour ? resolveTourOrganizer(tour) : null
  const orgContact = tour ? getOrganizerContactForTour(tour, org) : { organizerEmail: '', organizerId: '' }
  const hasChatEmail = Boolean(orgContact.organizerEmail)
  const isTraveler = isLoggedIn && user?.role === 'traveler'
  const bookingFieldsRef = useRef({ amount: '', people: '' })
  const handleBookingFieldsChange = useCallback((v) => {
    bookingFieldsRef.current = v
  }, [])

  async function startBookingChat() {
    if (!isTraveler || !tour || !hasChatEmail) return
    const { amount: bookingAmount, people: bookingPeople } = bookingFieldsRef.current
    const amt = String(bookingAmount).trim() ? Math.max(0, Number(bookingAmount)) : undefined
    const people = String(bookingPeople).trim() ? Math.max(1, Math.floor(Number(bookingPeople))) : undefined
    trackWanderEvent('wander_booking_intent', { tourSlug: tour.slug, quotedAmountKgs: amt, travelersCount: people })
    const th = await openThread(tour, { email: user.email, name: user.name }, orgContact, {
      kind: 'booking',
      deal: {
        quotedAmountKgs: amt != null && !Number.isNaN(amt) ? amt : undefined,
        travelersCount: people,
      },
    })
    if (th) navigate(`/chats/${th.id}`)
  }

  async function startInquiryChat() {
    if (!isTraveler || !tour || !hasChatEmail) return
    const th = await openThread(tour, { email: user.email, name: user.name }, orgContact, { kind: 'inquiry' })
    if (th) navigate(`/chats/${th.id}`)
  }

  if (!tour) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <h1 className="font-display text-xl font-bold text-white">{td.notFound}</h1>
        <Link to="/catalog" className="mt-6 inline-block text-emerald-400 hover:underline">
          {td.toCatalog}
        </Link>
      </div>
    )
  }

  const seo = seoTourDetail(tour.title, tour.regions?.join(', '))
  const priceLabel =
    tour.priceModel === 'per_group'
      ? `${tour.priceFrom.toLocaleString('ru-RU')} ${td.currency} (${td.perGroup})`
      : `${tour.priceFrom.toLocaleString('ru-RU')} ${td.currency} (${td.perPerson})`

  return (
    <>
      <DocumentTitle title={seo.title} description={seo.description} />
      <article
        className={`mx-auto max-w-4xl px-4 pt-6 sm:px-6 sm:pt-10 md:py-14 ${user?.role === 'organizer' ? 'pb-10 sm:pb-14' : 'pb-28 sm:pb-14'}`}
      >
        <div className="overflow-hidden rounded-2xl border border-white/[0.07] bg-gradient-to-b from-slate-900/65 to-slate-950/90 shadow-[0_28px_80px_-32px_rgba(0,0,0,0.55)] ring-1 ring-white/[0.04]">
          <div className="relative aspect-[16/10] max-h-52 bg-slate-800 sm:aspect-[21/9] sm:max-h-[22rem]">
            {tour.coverImage ? (
              <img src={tour.coverImage} alt="" className="h-full w-full object-cover" />
            ) : null}
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-slate-950/80 to-transparent"
              aria-hidden
            />
          </div>
          <div className="p-5 sm:p-10">
            <div className="flex flex-wrap gap-2">
              {tour.isHot ? (
                <span className="inline-block rounded-full bg-orange-500/90 px-3 py-1 text-xs font-bold uppercase text-white">
                  {td.hot}
                </span>
              ) : null}
              {tour.isPromoted ? (
                <span className="inline-block rounded-full border border-violet-400/50 bg-violet-600/80 px-3 py-1 text-xs font-bold uppercase text-violet-50">
                  {td.promoted}
                </span>
              ) : null}
            </div>
            <div className="mt-3 flex flex-wrap items-start justify-between gap-3 sm:mt-4">
              <h1 className="font-display text-xl font-bold leading-tight text-white sm:text-3xl">{tour.title}</h1>
              {isLoggedIn && user?.role === 'traveler' ? (
                <button
                  type="button"
                  onClick={() => toggle(tour.slug)}
                  className="shrink-0 rounded-xl border border-rose-500/30 bg-rose-950/30 px-4 py-2 text-sm font-medium text-rose-200 transition hover:bg-rose-950/50"
                >
                  {has(tour.slug) ? tc.favoriteRemove : tc.favoriteAdd}
                </button>
              ) : null}
            </div>
            <p className="mt-3 text-base font-bold text-emerald-300/95 sm:mt-4 sm:text-lg sm:font-semibold">{priceLabel}</p>
            <p className="mt-2 text-sm text-slate-400">
              {tour.durationDays} {td.days} · {tour.regions.join(', ')}
              {tour.departureFrom ? ` · ${td.from} ${tour.departureFrom}` : ''}
            </p>
            <p className="mt-6 text-sm leading-relaxed text-slate-300">{tour.shortDescription}</p>

            <h2 className="mt-10 font-display text-lg font-semibold text-white">{td.itinerary}</h2>
            <ol className="mt-4 space-y-3 sm:space-y-4">
              {tour.itinerary.map((d) => (
                <li key={d.day} className="rounded-xl border border-white/[0.08] bg-slate-950/55 p-4 shadow-inner shadow-black/20">
                  <p className="text-sm font-semibold text-violet-200">
                    {td.day} {d.day}: {d.title}
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">{d.description}</p>
                </li>
              ))}
            </ol>

            {tour.roadRoute?.stops?.length ? (
              <TourRoadRouteSection route={tour.roadRoute} labels={rr} />
            ) : null}

            <h2 className="mt-10 font-display text-lg font-semibold text-white">{td.nutrition}</h2>
            <p className="mt-2 text-sm text-slate-400">{tour.nutritionNote || tour.nutrition}</p>

            <h2 className="mt-10 font-display text-lg font-semibold text-white">{td.included}</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {tour.includedServices.map((s) => (
                <li
                  key={s}
                  className="rounded-full border border-emerald-500/30 bg-emerald-950/30 px-3 py-1 text-xs text-emerald-100/90"
                >
                  {s}
                </li>
              ))}
            </ul>

            {tour.gallery.length > 1 ? (
              <>
                <h2 className="mt-10 font-display text-lg font-semibold text-white">{td.gallery}</h2>
                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {tour.gallery.map((src, i) => (
                    <div key={i} className="aspect-video overflow-hidden rounded-lg bg-slate-800">
                      <img src={src} alt="" className="h-full w-full object-cover" loading="lazy" />
                    </div>
                  ))}
                </div>
              </>
            ) : null}

            <h2 className="mt-10 font-display text-lg font-semibold text-white">{td.dates}</h2>
            <p className="mt-2 text-sm text-slate-400">
              {tour.startDates.length > 0 ? tour.startDates.join(', ') : td.onRequest}
              {tour.startDatesNote ? ` · ${tour.startDatesNote}` : ''}
            </p>

            {isTraveler && hasChatEmail ? (
              <TravelerBookingAmounts
                key={tour.slug}
                priceFrom={tour.priceFrom}
                td={td}
                onValuesChange={handleBookingFieldsChange}
              />
            ) : null}

            {org ? (
              <div className="mt-10 rounded-2xl border border-white/10 bg-slate-950/60 p-5">
                <h3 className="text-sm font-semibold text-white">{td.organizerTourHeading}</h3>
                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
                  {org.slug ? (
                    <Link
                      to={`/orgs/${org.slug}`}
                      className="text-base font-semibold text-violet-200 hover:text-violet-100 hover:underline"
                    >
                      {org.companyName}
                    </Link>
                  ) : (
                    <span className="text-base font-semibold text-slate-200">{org.companyName}</span>
                  )}
                  {org.ratingAverage != null ? (
                    <StarRating value={org.ratingAverage} size="md" />
                  ) : (
                    <span className="text-xs text-slate-500">{td.organizerNoRating}</span>
                  )}
                </div>
                <p className="mt-2 text-sm text-slate-400">{org.description}</p>
                {org.serviceQuality && org.isPlatform ? (
                  <div className="mt-4 rounded-xl border border-emerald-500/20 bg-emerald-950/15 p-3">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-emerald-200/80">
                      {td.serviceQualityLabel}
                    </p>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-300">{org.serviceQuality}</p>
                  </div>
                ) : null}
                <p className="mt-4 text-sm text-slate-400">
                  {org.phone} · {org.email}
                </p>
              </div>
            ) : null}

            <div className="mt-8 hidden flex-col gap-3 sm:mt-10 sm:flex sm:flex-row sm:flex-wrap">
              {isTraveler && hasChatEmail ? (
                <>
                  <button type="button" onClick={startBookingChat} className="wa-btn-primary min-h-[52px] flex-1 sm:min-w-[11rem]">
                    {td.bookWithChat}
                  </button>
                  <button type="button" onClick={startInquiryChat} className="wa-btn-secondary min-h-[52px] flex-1 sm:min-w-[11rem]">
                    {td.messageOrganizer}
                  </button>
                </>
              ) : null}
              {!isLoggedIn ? (
                <button
                  type="button"
                  onClick={() => setAuthView?.('login')}
                  className="wa-btn-primary min-h-[52px] flex-1 sm:min-w-[11rem]"
                >
                  {td.loginToBookChat}
                </button>
              ) : null}
            </div>
            {!hasChatEmail ? (
              <p className="mt-3 text-xs text-amber-200/80">{td.noOrganizerEmail}</p>
            ) : null}

            <TourReviewsSection tourSlug={tour.slug} />
          </div>
        </div>
      </article>

      {user?.role !== 'organizer' ? (
      <div
        className="fixed bottom-0 left-0 right-0 z-50 border-t border-white/[0.08] bg-slate-950/90 px-3 py-3 shadow-[0_-12px_40px_-16px_rgba(0,0,0,0.45)] backdrop-blur-xl sm:hidden"
        style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom, 0px))' }}
      >
        <div className="mx-auto flex max-w-4xl flex-col gap-2">
          {isTraveler && hasChatEmail ? (
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={startBookingChat} className="wa-btn-primary min-h-[52px] w-full text-sm">
                {td.bookWithChat}
              </button>
              <button type="button" onClick={startInquiryChat} className="wa-btn-secondary min-h-[52px] w-full text-sm">
                {td.messageOrganizer}
              </button>
            </div>
          ) : null}
          {!isLoggedIn ? (
            <button type="button" onClick={() => setAuthView?.('login')} className="wa-btn-primary min-h-[52px] w-full text-sm">
              {td.loginToBookChat}
            </button>
          ) : null}
        </div>
      </div>
      ) : null}
    </>
  )
}
