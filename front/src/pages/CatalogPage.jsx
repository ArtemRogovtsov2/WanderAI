import DocumentTitle from '../components/layout/DocumentTitle.jsx'
import { SEO_CATALOG } from '../content/seoCopy.js'
import TourCard from '../components/tours/TourCard.jsx'
import { useI18n } from '../context/I18nContext.jsx'
import { useCatalogTours } from '../context/CatalogToursContext.jsx'

export default function CatalogPage() {
  const { t } = useI18n()
  const { allTours } = useCatalogTours()

  return (
    <>
      <DocumentTitle title={SEO_CATALOG.title} description={SEO_CATALOG.description} />
      <div className="wa-page">
        <h1 className="wa-h1">{t.catalogPage.title}</h1>
        <p className="wa-lead">{t.catalogPage.lead}</p>
        <div className="mt-12 grid auto-rows-fr gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {allTours.map((tour) => (
            <TourCard key={tour.id} tour={tour} />
          ))}
        </div>
      </div>
    </>
  )
}
