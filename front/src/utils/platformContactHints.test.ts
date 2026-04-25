import { describe, expect, it } from 'vitest'
import { getContactLeakFlags, hasContactLeak } from './platformContactHints'

describe('getContactLeakFlags', () => {
  it('returns false for plain tour copy without contacts', () => {
    const s = 'Три дня на Иссык-Куле, завтраки, трансфер из Бишкека. Группа до 8 человек.'
    expect(hasContactLeak(s)).toBe(false)
    expect(getContactLeakFlags(s)).toEqual({ hasPhone: false, hasMessengerOrEmail: false })
  })

  it('detects +996 and 996 without plus', () => {
    expect(hasContactLeak('Звоните +996 555 123 456')).toBe(true)
    expect(getContactLeakFlags('996555123456').hasPhone).toBe(true)
  })

  it('detects local Kyrgyz mobile', () => {
    expect(hasContactLeak('Лучше 0555123456')).toBe(true)
  })

  it('detects email', () => {
    expect(getContactLeakFlags('напишите guide@example.com').hasMessengerOrEmail).toBe(true)
  })

  it('detects wa.me and t.me', () => {
    expect(hasContactLeak('https://wa.me/996555111222')).toBe(true)
    expect(hasContactLeak('t.me/username')).toBe(true)
  })

  it('detects messenger keywords', () => {
    expect(hasContactLeak('пишите в телеграм')).toBe(true)
    expect(hasContactLeak('Напишите в WhatsApp')).toBe(true)
  })
})
