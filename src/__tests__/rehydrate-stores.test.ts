/**
 * @jest-environment node
 */
import { createJSONStorage } from 'zustand/middleware'

import { createStore, rehydrateStores } from '..'
import { data, rehydratedData } from '.'

// rehydrateStores lives in the framework-free core.
jest.mock('react', () => {
  throw new Error('@iremlopsum/zfy must not load React')
})

const stored = (name: string) =>
  JSON.stringify({ state: { name, data: rehydratedData }, version: 0 })

/** A storage that counts reads and can fail, keyed by store name. */
const countingStorage = (options: { failFor?: string[] } = {}) => {
  const reads: Record<string, number> = {}
  return {
    reads,
    storage: {
      getItem: async (key: string) => {
        reads[key] = (reads[key] ?? 0) + 1
        if (options.failFor?.includes(key)) throw new Error(`read ${key}`)
        return stored(key)
      },
      setItem: async () => {},
      removeItem: async () => {},
    },
  }
}

describe('💧 Core > rehydrateStores():', () => {
  it('reuses the hydration persist started at creation instead of reading storage again', async () => {
    const { reads, storage } = countingStorage()
    const store = createStore('once', data, {
      persist: { storage: createJSONStorage(() => storage) },
    })

    const result = await rehydrateStores([store])

    expect(result).toEqual({ errors: [] })
    expect(reads.once).toBe(1)
    expect(store.getState().data).toEqual(rehydratedData)

    await rehydrateStores([store])
    expect(reads.once).toBe(1)
  })

  it('reads storage again with force: true', async () => {
    const { reads, storage } = countingStorage()
    const store = createStore('forced', data, {
      persist: { storage: createJSONStorage(() => storage) },
    })

    await rehydrateStores([store])
    await rehydrateStores([store], { force: true })

    expect(reads.forced).toBe(2)
  })

  it('hydrates a store created with skipHydration, once, even when called concurrently', async () => {
    const { reads, storage } = countingStorage()
    const store = createStore('skipped', data, {
      persist: {
        storage: createJSONStorage(() => storage),
        skipHydration: true,
      },
    })
    expect(reads.skipped).toBeUndefined()

    await Promise.all([rehydrateStores([store]), rehydrateStores([store])])

    expect(reads.skipped).toBe(1)
    expect(store.getState().data).toEqual(rehydratedData)
  })

  it('never rejects: a failing store is reported by name, keeps its data, and the others hydrate', async () => {
    const { storage } = countingStorage({ failFor: ['broken'] })
    const broken = createStore('broken', data, {
      persist: { storage: createJSONStorage(() => storage) },
    })
    const healthy = createStore('healthy', data, {
      persist: { storage: createJSONStorage(() => storage) },
    })

    const { errors } = await rehydrateStores([broken, healthy])

    expect(errors).toHaveLength(1)
    expect(errors[0]?.name).toBe('broken')
    expect(errors[0]?.error).toEqual(new Error('read broken'))
    expect(broken.getState().data).toEqual(data)
    expect(healthy.getState().data).toEqual(rehydratedData)
  })

  it("settles when the store's own onRehydrateStorage throws", async () => {
    const { storage } = countingStorage()
    const store = createStore('throwing', data, {
      persist: {
        storage: createJSONStorage(() => storage),
        skipHydration: true,
        onRehydrateStorage: () => {
          throw new Error('callback')
        },
      },
    })

    const { errors } = await rehydrateStores([store])

    expect(errors).toEqual([{ name: 'throwing', error: new Error('callback') }])
  })

  it("still calls the store's own onRehydrateStorage callbacks", async () => {
    const { storage } = countingStorage()
    const after = jest.fn()
    const before = jest.fn(() => after)
    const store = createStore('callbacks', data, {
      persist: {
        storage: createJSONStorage(() => storage),
        onRehydrateStorage: before,
      },
    })

    await rehydrateStores([store])

    expect(before).toHaveBeenCalledTimes(1)
    expect(after).toHaveBeenCalledWith(store.getState(), undefined)
  })

  it('skips stores without persist', async () => {
    const store = createStore('plain', data)
    expect(await rehydrateStores([store])).toEqual({ errors: [] })
  })
})
