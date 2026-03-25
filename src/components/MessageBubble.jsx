import { stripItineraryBlock } from '../utils/parseItinerary.js'

export default function MessageBubble({ role, content, partial }) {
  const isUser = role === 'user'
  const motion = isUser ? 'wa-msg-user-in' : 'wa-msg-in'
  const text = isUser ? content : stripItineraryBlock(content)

  return (
    <div
      className={`flex w-full min-w-0 ${isUser ? 'justify-end' : 'justify-start'}`}
      lang="ru"
    >
      <div
        className={`${motion} max-w-full min-w-0 hyphens-auto sm:max-w-[min(100%,32rem)] rounded-2xl px-3 py-2.5 text-[15px] leading-[1.55] whitespace-pre-wrap break-words [overflow-wrap:anywhere] sm:px-4 sm:py-3 sm:text-[0.9375rem] sm:leading-relaxed transition-transform duration-200 ${
          isUser
            ? 'rounded-br-md bg-teal-700/90 text-teal-50 hover:brightness-110'
            : 'rounded-bl-md border border-slate-600/80 bg-slate-800/90 text-slate-100 hover:border-slate-500/80'
        }`}
      >
        {text}
        {!isUser && partial ? (
          <span
            className="ml-0.5 inline-block min-h-[1em] w-2 translate-y-px animate-pulse rounded-sm bg-teal-400/80 align-bottom"
            aria-hidden
          />
        ) : null}
      </div>
    </div>
  )
}
