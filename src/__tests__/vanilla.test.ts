/**
 * @jest-environment node
 */
import { createJSONStorage } from 'zustand/middleware'

import { createStore } from '..'
import * as deprecatedVanillaEntry from '../vanilla'
import { data, SyncStorage, rehydratedData } from '.'

import type { ZfyMiddlewareType } from '../types'

// The main entry point is framework-free so a server or another framework's bindings can use zfy
// without React: loading React anywhere in this file fails the run.
jest.mock('react', () => {
  throw new Error('@iremlopsum/zfy must not load React')
})

type StoreDataType = typeof data

describe('🍦 Framework-free > @iremlopsum/zfy/vanilla:', () => {
  it('is the 1.1 name for the main entry point, kept so old imports keep working', () => {
    expect(deprecatedVanillaEntry.createStore).toBe(createStore)
  })
})

describe('🍦 Framework-free > createStore():', () => {
  it('holds the same state as a React store: data, name, update and reset', () => {
    const store = createStore('vanilla', data)
    expect(store.getState().name).toBe('vanilla')
    expect(store.getState().data).toEqual(data)
    expect(store.getInitialState().data).toEqual(data)

    store.getState().update((draft) => {
      draft.file = 'changed'
    })
    expect(store.getState().data).toEqual({ file: 'changed' })
    // update goes through immer, so the initial data object is never mutated
    expect(data).toEqual({ file: 'create-store.test.ts' })

    store.getState().reset()
    expect(store.getState().data).toEqual(data)
  })

  it('tells subscribers about every change', () => {
    const store = createStore('vanilla', { count: 0 })
    const seen: number[] = []
    const unsubscribe = store.subscribe((state) => seen.push(state.data.count))

    store.getState().update((draft) => {
      draft.count += 1
    })
    store.getState().update((draft) => {
      draft.count += 1
    })
    unsubscribe()
    store.getState().update((draft) => {
      draft.count += 1
    })

    expect(seen).toEqual([1, 2])
  })

  it('validates its arguments like createStore from @iremlopsum/zfy/react', () => {
    // @ts-expect-error - testing invalid input
    expect(() => createStore()).toThrow(
      'You need to provide a unique store name string to createStore() as its first argument.'
    )
    // @ts-expect-error - testing invalid input
    expect(() => createStore('vanilla', data, { persist: true })).toThrow(
      "You need to provide an object to vanilla's createStore() options.persist. true is not an object."
    )
  })

  it('persists and rehydrates with the persist option', async () => {
    const store = createStore<StoreDataType>('jest', data, {
      persist: { storage: createJSONStorage(() => SyncStorage) },
    })
    await store.persist?.rehydrate()
    expect(store.persist?.hasHydrated()).toBe(true)
    expect(store.getState().data).toEqual(rehydratedData)
  })

  it('runs custom middlewares', () => {
    const names: string[] = []
    const recordName: ZfyMiddlewareType<StoreDataType> =
      (storeName, config) => (set, get, api) => {
        names.push(storeName)
        return config(set, get, api)
      }
    createStore<StoreDataType>('vanilla', data, {
      customMiddlewares: [recordName],
    })
    expect(names).toEqual(['vanilla'])
  })
})
