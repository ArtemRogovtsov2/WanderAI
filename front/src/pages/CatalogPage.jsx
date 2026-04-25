import { useMemo } from 'react'
import DocumentTitle from '../components/layout/DocumentTitle.jsx'
import { SEO_CATALOG } from '../content/seoCopy.js'
import TourCard from '../components/tours/TourCard.jsx'
import { useI18n } from '../context/I18nContext.jsx'
import { useCatalogTours } from '../context/CatalogToursContext.jsx'

export default function CatalogPage() {
  const { t } = useI18n()
  const { allTours } = useCatalogTours()

  const sortedTours = useMemo(() => {
    return [...allTours].sort((a, b) => {
      const pa = a.isPromoted ? 1 : 0
      const pb = b.isPromoted ? 1 : 0
      if (pa !== pb) return pb - pa
      return String(b.updatedAt).localeCompare(String(a.updatedAt))
    })
  }, [allTours])

  return (
    <>
      <DocumentTitle title={SEO_CATALOG.title} description={SEO_CATALOG.description} />
      <div className="wa-page">
        <h1 className="wa-h1 text-2xl sm:text-3xl md:text-4xl">{t.catalogPage.title}</h1>
        <p className="wa-lead text-sm sm:text-base">{t.catalogPage.lead}</p>
        <div className="mt-8 grid auto-rows-fr grid-cols-1 gap-5 sm:mt-12 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
          {sortedTours.map((tour) => (
            <TourCard key={tour.id} tour={tour} />
          ))}
        </div>
      </div>
    </>
  )
}
