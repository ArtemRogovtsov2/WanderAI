/** Только цифры (цены, суммы брони в KGS) — без букв и «договорённостей» в поле. */
export function digitsOnly(value: unknown): string {
  return String(value ?? '').replace(/\D/g, '')
}
