import type {
  StoreType,
  CreateStoreConfigType,
  CreateStoreOptionsType,
} from '../../types'

const middleware =
  <StoreDataType>(
    storeName: string,
    config: CreateStoreConfigType<StoreDataType>,
    options?: CreateStoreOptionsType<StoreDataType>
  ): CreateStoreConfigType<StoreDataType> =>
  (set: any, get: any, api: any): StoreType<StoreDataType> =>
    config(
      (args: any, replace?: boolean) => {
        const prevState = get().data
        // Run an updater function once and set its result: setting the function too would run
        // it a second time, repeating its side effects, and the log could show a different
        // payload from the one actually set.
        const payload = typeof args === 'function' ? args(get()) : args

        set(payload, replace)

        if (options?.log) {
          const newState = get().data

          console.group(
            `%c🗂 ${storeName
              .toLocaleString()
              .toLocaleUpperCase()} STORE UPDATED`,
            'font-weight:bold'
          )
          console.debug(
            '%cprevState',
            'font-weight:bold; color: #9E9E9E',
            prevState
          )
          console.debug(
            '%cpayload',
            'font-weight:bold; color: #27A3F7',
            (payload as StoreType<StoreDataType>).data
          )
          console.debug(
            '%cnewState',
            'font-weight:bold; color: #C6E40A',
            newState
          )
          console.groupEnd()
        }
      },
      get,
      api
    )

export default middleware
