import { act, renderHook, waitFor } from '@testing-library/react'
import { createJSONStorage } from 'zustand/middleware'

import { createStore as createCoreStore } from '..'
import {
  createStore,
  initStores,
  shallow,
  useRehydrate,
  useStore,
} from '../react'
import { data, rehydratedData, SyncStorage } from '.'

describe('🪝 React > useStore():', () => {
  it('reads a framework-free store, so one store works with and without React', () => {
    const store = createCoreStore('core', { count: 1 })
    const { result } = renderHook(() => useStore(store, (d) => d.count))

    expect(result.current).toBe(1)
    act(() => store.getState().update((d) => void (d.count += 1)))
    expect(result.current).toBe(2)
  })

  it('returns the whole state without a selector', () => {
    const store = createCoreStore('whole', { count: 1 })
    const { result } = renderHook(() => useStore(store))
    expect(result.current.data).toEqual({ count: 1 })
    expect(result.current.name).toBe('whole')
  })

  it('accepts a store from the React createStore', () => {
    const useCounter = createStore('hook', { count: 3 })
    const { result } = renderHook(() => useStore(useCounter, (d) => d.count))
    expect(result.current).toBe(3)
  })
})

describe('🪝 React > equalityFn:', () => {
  // Regression: zustand 5's `create` ignored the second argument, so an object selector made a new
  // snapshot on every read and React threw "Maximum update depth exceeded".
  it('an object selector with shallow renders and keeps its reference while equal', () => {
    const useUser = createStore('user', { a: 1, b: 2 })
    let renders = 0
    const { result } = renderHook(() => {
      renders += 1
      return useUser((d) => ({ a: d.a }), shallow)
    })

    const first = result.current
    expect(first).toEqual({ a: 1 })

    act(() => useUser.getState().update((d) => void (d.b += 1)))
    expect(result.current).toBe(first)
    const rendersBefore = renders

    act(() => useUser.getState().update((d) => void (d.a += 1)))
    expect(result.current).toEqual({ a: 2 })
    expect(renders).toBe(rendersBefore + 1)
  })

  it('useStores passes equalityFn through', () => {
    const user = createStore('userA', { a: 1, b: 2 })
    const { useStores } = initStores<{ userA: { a: number; b: number } }>([
      user,
    ])
    const { result } = renderHook(() =>
      useStores('userA', (d) => ({ a: d.a }), shallow)
    )
    expect(result.current).toEqual({ a: 1 })
  })
})

describe('🪝 React > createStore():', () => {
  it('keeps the store methods on the hook, including persist and subscribeWithSelector', () => {
    const useStoreHook = createStore('methods', data, {
      subscribe: true,
      persist: { storage: createJSONStorage(() => SyncStorage) },
    })

    expect(typeof useStoreHook.getState).toBe('function')
    expect(typeof useStoreHook.getInitialState).toBe('function')
    expect(typeof useStoreHook.setState).toBe('function')
    expect(typeof useStoreHook.subscribe).toBe('function')
    expect(typeof useStoreHook.persist?.rehydrate).toBe('function')
    expect(typeof useStoreHook.subscribeWithSelector).toBe('function')
  })
})

describe('🪝 React > initStores():', () => {
  it('rejects two stores with the same name', () => {
    const a = createStore('same', data)
    const b = createStore('same', data)
    expect(() => initStores([a, b])).toThrow(
      'Each store passed to initStores() needs a unique name. These are used more than once: same.'
    )
  })
})

describe('🪝 React > useRehydrate():', () => {
  const countingStorage = (failFor?: string) => {
    const reads: Record<string, number> = {}
    return {
      reads,
      storage: createJSONStorage<any>(() => ({
        getItem: (key: string) => {
          reads[key] = (reads[key] ?? 0) + 1
          if (key === failFor) throw new Error(`read ${key}`)
          return JSON.stringify({
            state: { name: key, data: rehydratedData },
            version: 0,
          })
        },
        setItem: () => {},
        removeItem: () => {},
      })),
    }
  }

  // Regression: a new array on each render re-ran the hydration on every render.
  it('hydrates once with an inline array, however often it re-renders', async () => {
    const { reads, storage } = countingStorage()
    const store = createStore('inline', data, {
      persist: { storage, skipHydration: true },
    })

    const { result, rerender } = renderHook(() => useRehydrate([store]))
    await waitFor(() => expect(result.current).toBe(true))
    rerender()
    rerender()

    expect(reads.inline).toBe(1)
  })

  // Regression: one failing store used to leave the gate closed forever.
  it('finishes when a store fails, and reports it to onError', async () => {
    const { storage } = countingStorage('failing')
    const failing = createStore('failing', data, { persist: { storage } })
    const onError = jest.fn()

    const { result } = renderHook(() => useRehydrate([failing], { onError }))

    await waitFor(() => expect(result.current).toBe(true))
    expect(onError).toHaveBeenCalledWith([
      { name: 'failing', error: new Error('read failing') },
    ])
  })
})
