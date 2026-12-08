import { persist } from 'zustand/middleware'

import { startHydration } from '../hydration'

import type {
  StoreType,
  CreateStoreConfigType,
  CreateStoreOptionsType,
} from '../../types'

const middleware = <StoreDataType>(
  storeName: string,
  config: CreateStoreConfigType<StoreDataType>,
  options?: CreateStoreOptionsType<StoreDataType>
): CreateStoreConfigType<StoreDataType> => {
  const {
    name = storeName,
    onRehydrateStorage,
    ...rest
  } = options?.persist ?? ({} as NonNullable<typeof options>['persist'] & {})

  // persist calls the config, then sets `api.persist`, then hydrates, so `store.persist` exists by
  // the time `onRehydrateStorage` runs.
  let store: { persist?: object } | undefined
  const configWithStore: CreateStoreConfigType<StoreDataType> = (
    set,
    get,
    api
  ) => {
    store = api as { persist?: object }
    return config(set, get, api)
  }

  return persist(configWithStore, {
    name,
    ...rest,
    onRehydrateStorage: (state: StoreType<StoreDataType>) => {
      const settle = store?.persist ? startHydration(store.persist) : () => {}

      let afterRehydration: ReturnType<NonNullable<typeof onRehydrateStorage>>
      try {
        afterRehydration = onRehydrateStorage?.(state)
      } catch (error) {
        settle({ error })
        throw error
      }

      return (
        rehydratedState: StoreType<StoreDataType> | undefined,
        error: unknown
      ) => {
        try {
          afterRehydration?.(rehydratedState, error)
        } finally {
          settle({ error })
        }
      }
    },
  }) as any
}

export default middleware
