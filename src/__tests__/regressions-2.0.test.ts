/**
 * @jest-environment node
 */
import { createJSONStorage } from 'zustand/middleware'

import { createStore, rehydrateStores } from '..'

jest.spyOn(console, 'group').mockImplementation(() => {})
jest.spyOn(console, 'groupEnd').mockImplementation(() => {})
jest.spyOn(console, 'debug').mockImplementation(() => {})

const memoryStorage = (saved: Record<string, string> = {}) => ({
  saved,
  storage: createJSONStorage<any>(() => ({
    getItem: (key: string) => saved[key] ?? null,
    setItem: (key: string, value: string) => {
      saved[key] = value
    },
    removeItem: (key: string) => {
      delete saved[key]
    },
  })),
})

describe('🐛 2.0 regressions > logger:', () => {
  // Regression: with `log: true`, the logger ran the updater to log its payload, then handed the
  // same updater to `set`, which ran it again.
  it('runs an update() producer once with log: true', () => {
    const store = createStore(
      'logged',
      { items: [] as number[] },
      { log: true }
    )
    let calls = 0

    store.getState().update((data) => {
      calls += 1
      data.items.push(calls)
    })

    expect(calls).toBe(1)
    expect(store.getState().data.items).toEqual([1])
  })
})

describe('🐛 2.0 regressions > persist:', () => {
  // Regression: zustand's default merge replaced `data` as a whole, so fields added to the initial
  // data after the last save were lost on rehydrate.
  it('keeps fields added to the initial data after the last save, at every depth', async () => {
    const { storage } = memoryStorage({
      settings: JSON.stringify({
        state: { data: { theme: 'dark', notify: { email: false } } },
        version: 0,
      }),
    })

    const store = createStore(
      'settings',
      {
        theme: 'light',
        added: 'new',
        notify: { email: true, push: true },
        tags: ['a', 'b'],
      },
      { persist: { storage } }
    )
    await rehydrateStores([store])

    expect(store.getState().data).toEqual({
      theme: 'dark',
      added: 'new',
      notify: { email: false, push: true },
      tags: ['a', 'b'],
    })
  })

  it('takes saved arrays as a whole', async () => {
    const { storage } = memoryStorage({
      list: JSON.stringify({ state: { data: { tags: ['x'] } }, version: 0 }),
    })

    const store = createStore(
      'list',
      { tags: ['a', 'b'] },
      { persist: { storage } }
    )
    await rehydrateStores([store])

    expect(store.getState().data.tags).toEqual(['x'])
  })

  it('saves only data, and still reads what 1.x saved (with the name)', async () => {
    const { saved, storage } = memoryStorage({
      old: JSON.stringify({
        state: { name: 'old', data: { count: 5 } },
        version: 0,
      }),
    })

    const store = createStore(
      'old',
      { count: 0, added: true },
      { persist: { storage } }
    )
    await rehydrateStores([store])
    expect(store.getState().data).toEqual({ count: 5, added: true })
    expect(store.getState().name).toBe('old')

    store.getState().update((data) => {
      data.count = 6
    })
    expect(JSON.parse(saved.old as string).state).toEqual({
      data: { count: 6, added: true },
    })
  })

  it("uses the store's own merge and partialize when given", async () => {
    const { saved, storage } = memoryStorage({
      own: JSON.stringify({ state: { data: { count: 5 } }, version: 0 }),
    })

    const store = createStore(
      'own',
      { count: 0, added: true },
      {
        persist: {
          storage,
          merge: (persisted: any, current) => ({
            ...current,
            data: persisted.data,
          }),
          partialize: (state) => state,
        },
      }
    )
    await rehydrateStores([store])
    expect(store.getState().data).toEqual({ count: 5 })

    store.getState().reset()
    expect(JSON.parse(saved.own as string).state.name).toBe('own')
  })
})
