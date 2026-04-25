import { Link } from 'react-router-dom'
import DocumentTitle from '../components/layout/DocumentTitle.jsx'
import { useI18n } from '../context/I18nContext.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useBookingChats } from '../context/BookingChatsContext.jsx'

export default function OrganizerMessagesPage() {
  const { t } = useI18n()
  const bc = t.bookingChat
  const { user } = useAuth()
  const { listForOrganizer } = useBookingChats()
  const list = user?.email ? listForOrganizer(user.email) : []

  return (
    <>
      <DocumentTitle title={bc.listTitleOrganizer} description={bc.listDesc} />
      <div className="wa-page max-w-2xl">
        <h1 className="wa-h1">{bc.listTitleOrganizer}</h1>
        <p className="wa-lead">{bc.listLeadOrganizer}</p>

        {list.length === 0 ? (
          <p className="mt-10 text-sm text-slate-500">{bc.listEmptyOrganizer}</p>
        ) : (
          <ul className="mt-8 space-y-3">
            {list.map((th) => (
              <li key={th.id}>
                <Link
                  to={`/organizer/messages/${th.id}`}
                  className="flex flex-col gap-1 rounded-xl border border-white/10 bg-slate-950/50 px-4 py-4 transition hover:border-violet-500/30"
                >
                  <span className="font-medium text-white">{th.tourTitle}</span>
                  <span className="text-xs text-slate-400">
                    {th.travelerName} · {th.travelerEmail}
                  </span>
                  <span className="text-xs text-slate-500">
                    {th.tourCompleted ? bc.badgeCompleted : bc.badgeActive} · {th.messages.length} {bc.messages}
                    {th.dealStatus === 'confirmed'
                      ? ` · ${bc.statusConfirmed}`
                      : th.dealStatus === 'cancelled'
                        ? ` · ${bc.statusCancelled}`
                        : th.dealStatus
                          ? ` · ${bc.statusPending}`
                          : null}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  )
}
