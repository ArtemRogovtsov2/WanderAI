/** Склонение «день» для заголовка плана (RU) и упрощённые варианты EN/KY. */
export function tripDayWord(n, lang, pf) {
  if (lang === 'en') return n === 1 ? pf.dayOne : pf.dayMany
  if (lang === 'ky') return pf.dayOne
  const x = n % 100
  const m = n % 10
  if (x > 10 && x < 20) return pf.dayMany
  if (m === 1) return pf.dayOne
  if (m >= 2 && m <= 4) return pf.dayFew
  return pf.dayMany
}
