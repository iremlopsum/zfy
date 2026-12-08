import { useRef } from 'react'
import { useStore as useZustandStore } from 'zustand'

import type {
  StoreType,
  EqualityChecker,
  ZfyStore,
  CreateStoreType,
} from '../types'

type UseStoreType = {
  <StoreDataType>(
    store: ZfyStore<StoreDataType> | CreateStoreType<StoreDataType>
  ): StoreType<StoreDataType>
  <StoreDataType, U>(
    store: ZfyStore<StoreDataType> | CreateStoreType<StoreDataType>,
    selector: (data: StoreDataType) => U,
    equalityFn?: EqualityChecker<U>
  ): U
}

/**
 * Reads a zfy store in a React component and re-renders when the selected value changes.
 *
 * Without a selector, it returns the whole state (`data`, `name`, `update`, `reset`). With an
 * `equalityFn` (for example `shallow`), a selected value equal to the previous one keeps the
 * previous reference, so a selector may return a new object or array on each call.
 * @param store - A store from `createStore` in `@iremlopsum/zfy` or `@iremlopsum/zfy/react`.
 * @param selector - Optional. Picks the value to read from the store's `data`.
 * @param equalityFn - Optional. Decides whether a newly selected value equals the previous one.
 */
const useStore: UseStoreType = <StoreDataType, U>(
  store: ZfyStore<StoreDataType> | CreateStoreType<StoreDataType>,
  selector?: (data: StoreDataType) => U,
  equalityFn?: EqualityChecker<U>
) => {
  // Same technique as zustand's `useShallow`: keep the last selected value and return it while the
  // new one is equal, so `useSyncExternalStore` sees a stable snapshot. It needs no dependency,
  // unlike `zustand/traditional`, which needs `use-sync-external-store`.
  const previous = useRef<{ value: U } | null>(null)

  return useZustandStore(
    store as ZfyStore<StoreDataType>,
    (state: StoreType<StoreDataType>) => {
      if (!selector) return state

      const next = selector(state.data)
      if (!equalityFn) return next

      if (previous.current && equalityFn(previous.current.value, next)) {
        return previous.current.value
      }
      previous.current = { value: next }
      return next
    }
  )
}

export default useStore
