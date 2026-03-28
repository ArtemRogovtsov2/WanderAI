/** Только доверенные CDN, чтобы не подставлять случайные ссылки из модели. */
export function isTrustedItineraryImageUrl(u: string | null | undefined): boolean {
  if (typeof u !== 'string' || !u.startsWith('https://')) return false
  try {
    const { hostname } = new URL(u)
    return (
      hostname === 'upload.wikimedia.org' ||
      hostname === 'commons.wikimedia.org' ||
      hostname.endsWith('.wikimedia.org')
    )
  } catch {
    return false
  }
}
