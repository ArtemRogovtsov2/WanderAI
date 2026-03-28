import { Link, useParams } from 'react-router-dom'
import DocumentTitle from '../components/layout/DocumentTitle.jsx'
import { seoTourDetail } from '../content/seoCopy.js'
import { resolveTourOrganizer } from '../data/toursSeed.js'
import { useI18n } from '../context/I18nContext.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useFavorites } from '../context/FavoritesContext.jsx'
import { useCatalogTours } from '../context/CatalogToursContext.jsx'
import StarRating from '../components/organizers/StarRating.jsx'

export default function TourDetailPage() {
  const { slug } = useParams()
  const { t } = useI18n()
  const { isLoggedIn, user } = useAuth()
  const { toggle, has } = useFavorites()
  const { getTourBySlug } = useCatalogTours()
  const tc = t.tourCard
  const td = t.tourDetailPage
  const tour = slug ? getTourBySlug(slug) : null
  const org = tour ? resolveTourOrganizer(tour) : null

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
      <article className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900/40">
          <div className="aspect-[21/9] max-h-[22rem] bg-slate-800">
            {tour.coverImage ? (
              <img src={tour.coverImage} alt="" className="h-full w-full object-cover" />
            ) : null}
          </div>
          <div className="p-6 sm:p-10">
            {tour.isHot ? (
              <span className="inline-block rounded-full bg-orange-500/90 px-3 py-1 text-xs font-bold uppercase text-white">
                {td.hot}
              </span>
            ) : null}
            <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
              <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">{tour.title}</h1>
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
            <p className="mt-4 text-lg font-semibold text-emerald-300/95">{priceLabel}</p>
            <p className="mt-2 text-sm text-slate-400">
              {tour.durationDays} {td.days} · {tour.regions.join(', ')}
              {tour.departureFrom ? ` · ${td.from} ${tour.departureFrom}` : ''}
            </p>
            <p className="mt-6 text-sm leading-relaxed text-slate-300">{tour.shortDescription}</p>

            <h2 className="mt-10 font-display text-lg font-semibold text-white">{td.itinerary}</h2>
            <ol className="mt-4 space-y-4">
              {tour.itinerary.map((d) => (
                <li key={d.day} className="rounded-xl border border-white/10 bg-slate-950/50 p-4">
                  <p className="text-sm font-semibold text-violet-200">
                    {td.day} {d.day}: {d.title}
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">{d.description}</p>
                </li>
              ))}
            </ol>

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

            <div className="mt-10 flex flex-col gap-3 sm:flex-row">
              <a
                href={`mailto:${org?.email || 'hello@wanderai.local'}?subject=${encodeURIComponent(`Бронь: ${tour.title}`)}`}
                className="inline-flex min-h-[52px] flex-1 items-center justify-center rounded-2xl bg-gradient-to-r from-violet-600 to-emerald-600 px-6 text-sm font-semibold text-white transition hover:from-violet-500 hover:to-emerald-500"
              >
                {td.book}
              </a>
              {org?.phone ? (
                <a
                  href={`tel:${String(org.phone).replace(/[^\d+]/g, '')}`}
                  className="inline-flex min-h-[52px] flex-1 items-center justify-center rounded-2xl border border-white/20 px-6 text-sm font-semibold text-slate-200 transition hover:bg-white/5"
                >
                  {td.contactOrg}
                </a>
              ) : null}
            </div>
            <p className="mt-4 text-xs text-slate-600">{td.disclaimer}</p>
          </div>
        </div>
      </article>
    </>
  )
}
