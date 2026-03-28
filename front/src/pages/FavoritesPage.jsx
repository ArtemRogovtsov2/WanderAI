import { Link } from 'react-router-dom'
import DocumentTitle from '../components/layout/DocumentTitle.jsx'
import { useI18n } from '../context/I18nContext.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useFavorites } from '../context/FavoritesContext.jsx'
import TourCard from '../components/tours/TourCard.jsx'
import { useCatalogTours } from '../context/CatalogToursContext.jsx'

export default function FavoritesPage() {
  const { t } = useI18n()
  const { isLoggedIn, user } = useAuth()
  const { slugs } = useFavorites()
  const { allTours } = useCatalogTours()
  const f = t.favoritesPage

  const tours = allTours.filter((tour) => slugs.includes(tour.slug))

  if (!isLoggedIn || user?.role !== 'traveler') {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <p className="text-slate-400">{f.needTraveler}</p>
        <Link to="/" className="mt-6 inline-block text-emerald-400 hover:underline">
          {f.toHome}
        </Link>
      </div>
    )
  }

  return (
    <>
      <DocumentTitle title={f.title} description={f.description} />
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">{f.heading}</h1>
        <p className="mt-2 text-sm text-slate-400">{f.lead}</p>
        {tours.length === 0 ? (
          <p className="mt-12 text-center text-sm text-slate-500">{f.empty}</p>
        ) : (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {tours.map((tour) => (
              <TourCard key={tour.id} tour={tour} />
            ))}
          </div>
        )}
      </div>
    </>
  )
}
