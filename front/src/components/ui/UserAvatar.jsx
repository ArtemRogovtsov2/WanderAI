/**
 * Аватар: фото пользователя или универсальная иконка силуэта.
 * @param {{ src?: string | null, alt?: string, size?: 'sm' | 'md' | 'lg', className?: string }} props
 */
export default function UserAvatar({ src, alt = '', size = 'md', className = '' }) {
  const dim =
    size === 'lg' ? 'h-16 w-16' : size === 'sm' ? 'h-9 w-9' : 'h-10 w-10'
  const iconClass = size === 'lg' ? 'h-9 w-9' : size === 'sm' ? 'h-5 w-5' : 'h-5 w-5'

  if (src && String(src).startsWith('data:image/')) {
    return (
      <span
        className={`relative inline-flex shrink-0 overflow-hidden rounded-xl border border-white/15 bg-slate-800 ${dim} ${className}`}
      >
        <img src={src} alt={alt} className="h-full w-full object-cover" />
      </span>
    )
  }

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-xl border border-white/15 bg-slate-800/90 text-slate-400 ${dim} ${className}`}
      aria-hidden={!alt}
    >
      <svg className={iconClass} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
        <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
      </svg>
      {alt ? <span className="sr-only">{alt}</span> : null}
    </span>
  )
}
