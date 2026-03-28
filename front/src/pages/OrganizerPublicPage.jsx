import { Link, useParams } from 'react-router-dom'
import DocumentTitle from '../components/layout/DocumentTitle.jsx'
import StarRating from '../components/organizers/StarRating.jsx'
import TourCard from '../components/tours/TourCard.jsx'
import { getOrganizerBySlug } from '../data/toursSeed.js'
import { useCatalogTours } from '../context/CatalogToursContext.jsx'
import { useI18n } from '../context/I18nContext.jsx'

export default function OrganizerPublicPage() {
  const { slug } = useParams()
  const { t } = useI18n()
  const p = t.organizerPublicPage
  const { allTours } = useCatalogTours()
  const org = slug ? getOrganizerBySlug(slug) : null
  const tours = org ? allTours.filter((tour) => tour.organizerId === org.id) : []

  if (!org) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <h1 className="font-display text-xl font-bold text-white">{p.notFound}</h1>
        <Link to="/catalog" className="mt-6 inline-block text-emerald-400 hover:underline">
          {p.toCatalog}
        </Link>
      </div>
    )
  }

  return (
    <>
      <DocumentTitle title={`${org.companyName} | WanderAI`} description={org.description} />
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
        <p className="text-xs font-semibold uppercase tracking-wider text-violet-300/90">{p.badge}</p>
        <h1 className="mt-3 font-display text-2xl font-bold text-white sm:text-3xl">{org.companyName}</h1>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <StarRating value={org.ratingAverage} size="md" />
          {org.reviewsCount != null ? (
            <span className="text-sm text-slate-500">
              {p.reviewsCount}: {org.reviewsCount}
            </span>
          ) : null}
        </div>
        <p className="mt-6 text-sm leading-relaxed text-slate-300">{org.description}</p>
        <div className="mt-6 rounded-2xl border border-emerald-500/20 bg-emerald-950/15 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-200/80">{p.serviceTitle}</p>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">{org.serviceQuality}</p>
        </div>
        <p className="mt-6 text-sm text-slate-400">
          {org.phone} · {org.email}
        </p>

        <h2 className="mt-12 font-display text-xl font-semibold text-white">{p.toursTitle}</h2>
        {tours.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">{p.noTours}</p>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            {tours.map((tour) => (
              <TourCard key={tour.id} tour={tour} />
            ))}
          </div>
        )}
      </div>
    </>
  )
}
