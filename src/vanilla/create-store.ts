import { createStore as createZustandStore } from 'zustand/vanilla'

import storeConfig from '../internals/store-config'

import type {
  StoreType,
  CreateStoreOptionsType,
  CreateVanillaStoreType,
} from '../types'

/**
 * Creates a zfy store without React, for servers, workers and scripts. It takes the same
 * arguments and options as `createStore` from `@iremlopsum/zfy` and holds the same state;
 * read it with `store.getState().data`, change it with `store.getState().update()`, and
 * watch it with `store.subscribe()`.
 * @param storeName - Name of the store.
 * @param data - Initial data of the store.
 * @param options - Optional. Config to use for store setup.
 */
export default function <StoreDataType>(
  storeName: string,
  data: StoreDataType,
  options?: CreateStoreOptionsType<StoreDataType>
): CreateVanillaStoreType<StoreDataType> {
  return createZustandStore<StoreType<StoreDataType>>(
    storeConfig(storeName, data, options)
  ) as unknown as CreateVanillaStoreType<StoreDataType>
}
