import { useI18n } from '../../context/I18nContext.jsx'
import { useCatalogTours } from '../../context/CatalogToursContext.jsx'
import TourCard from './TourCard.jsx'

export default function BurningToursSection() {
  const { t } = useI18n()
  const { allTours } = useCatalogTours()
  const hot = allTours.filter((tour) => tour.isHot)

  return (
    <section id="burning-tours" className="scroll-mt-20 py-16 sm:scroll-mt-24 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">{t.burningTours.title}</h2>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-400">{t.burningTours.lead}</p>
        <div className="mt-8 grid grid-cols-1 gap-5 sm:mt-12 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
          {hot.map((tour) => (
            <TourCard key={tour.id} tour={tour} />
          ))}
        </div>
      </div>
    </section>
  )
}
