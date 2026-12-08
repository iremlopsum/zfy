import createCoreStore from '../create-store'
import useStore from './use-store'

import type {
  EqualityChecker,
  CreateStoreType,
  CreateStoreOptionsType,
} from '../types'

/**
 * Creates a zfy store and returns it as a React hook: `useUser(selector, equalityFn?)` reads it,
 * and the store's methods (`getState`, `setState`, `subscribe`, `persist`, ...) are on the hook.
 *
 * It's a store from `createStore` in `@iremlopsum/zfy`, read with `useStore`, so it's the same as
 * creating that store and calling `useStore(store, selector)`.
 * @param storeName - Name of the store.
 * @param data - Initial data of the store.
 * @param options - Optional. Config to use for store setup.
 */
export default function <StoreDataType>(
  storeName: string,
  data: StoreDataType,
  options?: CreateStoreOptionsType<StoreDataType>
): CreateStoreType<StoreDataType> {
  const store = createCoreStore(storeName, data, options)

  const useBoundStore = <U>(
    selector?: (data: StoreDataType) => U,
    equalityFn?: EqualityChecker<U>
  ) => useStore(store, selector as (data: StoreDataType) => U, equalityFn)

  // Copies `getState`, `getInitialState`, `setState`, `subscribe`, and `persist` and
  // `subscribeWithSelector` when the store has them, as zustand's own `create` does.
  return Object.assign(useBoundStore, store) as CreateStoreType<StoreDataType>
}
