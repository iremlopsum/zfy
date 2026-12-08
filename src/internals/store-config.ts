import { produce } from 'immer'

import { validateCreateStore } from './validations'
import createMiddlewares from './middlewares/create-middlewares'

import type {
  StoreType,
  CreateStoreConfigType,
  CreateStoreOptionsType,
} from '../types'

/**
 * The part of a zfy store that doesn't depend on React: validates the arguments and returns the
 * zustand state creator (the store's `data`, `name`, `update` and `reset`) with the configured
 * middlewares applied. The React `createStore` hands it to zustand's `create`, and the
 * framework-free `createStore` to `zustand/vanilla`, so both kinds of store behave the same.
 */
export default function storeConfig<StoreDataType>(
  storeName: string,
  data: StoreDataType,
  options?: CreateStoreOptionsType<StoreDataType>
): CreateStoreConfigType<StoreDataType> {
  validateCreateStore<StoreDataType>({
    storeName,
    data,
    options,
  })

  const applyMiddlewares = createMiddlewares(storeName, options) as (
    n: string,
    s: CreateStoreConfigType<StoreDataType>
  ) => CreateStoreConfigType<StoreDataType>

  return applyMiddlewares(storeName, (set: any) => ({
    data,
    name: storeName,
    update: (producer: (data: StoreDataType) => void): void =>
      set(
        produce((currentStore: StoreType<StoreDataType>) => {
          producer(currentStore.data)
        })
      ),
    reset: (): void => set({ data }),
  }))
}
