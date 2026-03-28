import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  clearAllForTrip,
  loadPersistedApp,
  loadPersistedChat,
  savePersistedApp,
  savePersistedChat,
  tripDraftFromSessionKey,
  tripSessionKey,
} from './wanderaiPersist.js'

function createMemoryStorage(): Storage {
  const map = new Map<string, string>()
  return {
    get length() {
      return map.size
    },
    clear() {
      map.clear()
    },
    getItem(k: string) {
      return map.get(k) ?? null
    },
    setItem(k: string, v: string) {
      map.set(k, v)
    },
    removeItem(k: string) {
      map.delete(k)
    },
    key(i: number) {
      return [...map.keys()][i] ?? null
    },
  } as Storage
}

const originalLocalStorage = globalThis.localStorage

beforeEach(() => {
  Object.defineProperty(globalThis, 'localStorage', {
    value: createMemoryStorage(),
    configurable: true,
    writable: true,
  })
})

afterEach(() => {
  Object.defineProperty(globalThis, 'localStorage', {
    value: originalLocalStorage,
    configurable: true,
    writable: true,
  })
})

describe('tripSessionKey', () => {
  it('is stable for same trip fields', () => {
    const trip = {
      city: 'Бишкек',
      dates: '2025-04-01',
      days: 3,
      activityIds: ['b', 'a'],
      dietary: ['vegan', 'halal'],
    }
    expect(tripSessionKey(trip)).toBe(tripSessionKey({ ...trip, activityIds: ['a', 'b'] }))
  })

  it('returns empty for bad input', () => {
    expect(tripSessionKey(null)).toBe('')
    expect(tripSessionKey(undefined)).toBe('')
  })
})

describe('tripDraftFromSessionKey', () => {
  it('roundtrips with tripSessionKey for typical draft', () => {
    const trip = {
      city: 'Каракол',
      origin: 'Бишкек',
      dates: '2026-04-01',
      days: 5,
      budgetTier: 'standard',
      companions: 'solo',
      activityIds: ['a', 'b'],
      dietary: ['halal'],
      interests: 'горы',
    }
    const key = tripSessionKey(trip)
    const back = tripDraftFromSessionKey(key)
    expect(back?.city).toBe('Каракол')
    expect(back?.origin).toBe('Бишкек')
    expect(back?.days).toBe(5)
    expect(tripSessionKey(back)).toBe(key)
  })
})

describe('persist app + chat', () => {
  it('roundtrips app state and clears on clearAllForTrip', () => {
    savePersistedApp({ city: 'Ош', dates: '2025-05-01' })
    const loaded = loadPersistedApp()
    expect(loaded?.city).toBe('Ош')

    const key = tripSessionKey(loaded!)
    savePersistedChat(key, [
      { role: 'user', content: 'hi' },
      { role: 'assistant', content: 'hello', partial: true },
    ])
    const chat = loadPersistedChat(key)
    expect(chat).toHaveLength(1)
    expect(chat?.[0]?.content).toBe('hi')

    clearAllForTrip(loaded!)
    expect(loadPersistedApp()).toBeNull()
    expect(loadPersistedChat(key)).toBeNull()
  })
})
