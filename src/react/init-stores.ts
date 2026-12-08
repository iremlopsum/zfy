import invariant from '../internals/invariant'
import { validateInitStores } from '../internals/validations'
import rehydrateStores from '../rehydrate-stores'
import useStore from './use-store'

import type {
  InitStoresType,
  CreateStoreType,
  RehydrateOptionsType,
  InitStoresResetOptionsType,
} from '../types'

/**
 * Hooks that let you consume data from any of the stores provided to `initStores()`.
 * @param stores - Array of stores to use. Each store's name must be unique.
 * @returns Array with your stores accessible in a object & a Hook to consume your stores data from within a React component.
 */
export default function <
  StoresDataType,
  StoresType extends CreateStoreType<any>[] = CreateStoreType<any>[]
>(stores: StoresType): InitStoresType<StoresDataType> {
  validateInitStores(stores)

  const storesNames = stores.map((store) => store.getState().name)

  const rehydrate = (options?: RehydrateOptionsType) =>
    rehydrateStores(stores, options)

  const reset = (options?: InitStoresResetOptionsType<StoresDataType>) =>
    stores
      .filter(
        (store) =>
          !options?.omit ||
          !options.omit.includes(store.getState().name as keyof StoresDataType)
      )
      .forEach((store) => store.getState().reset())

  const useStores: InitStoresType<StoresDataType>['useStores'] = (
    storeName,
    selector,
    equalityFn
  ) => {
    const store = stores.find((item) => item.getState().name === storeName)

    invariant(
      store !== undefined,
      `'${String(
        storeName
      )}' is not a valid store name. Did you mean any of these: ${storesNames.map(
        (validName) => `\n• ${String(validName)}`
      )}`
    )

    return useStore(store as CreateStoreType<any>, selector, equalityFn)
  }

  return {
    stores: stores.reduce(
      (value, store, index) => ({ ...value, [storesNames[index]]: store }),
      {
        rehydrate,
        reset,
      } as InitStoresType<StoresDataType>['stores']
    ),
    useStores,
  }
}
