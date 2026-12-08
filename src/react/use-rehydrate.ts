import { useState, useEffect, useRef } from 'react'

import rehydrateStores from '../rehydrate-stores'
import { validateUseRehydrate } from '../internals/validations'

import type { RehydratableStoreType, RehydrateErrorType } from '../types'

export type UseRehydrateOptionsType = {
  /** Called once with the stores that failed to hydrate. They keep their current data. */
  onError?: (errors: RehydrateErrorType[]) => void
}

/**
 * Hook that makes sure persisted stores have hydrated, for example on app launch.
 *
 * It hydrates once per set of store names, not on every render, so an inline array is fine. It
 * reuses a hydration that's running or done (see `rehydrateStores`). Once it returns `true`, it
 * keeps returning `true`, even when `stores` changes. A store that fails doesn't block it: it
 * still returns `true` and reports the failure to `onError`.
 * @param stores - Array containing all the zustand stores to rehydrate.
 * @param options - Optional. `onError` receives the stores that failed.
 * @returns A boolean indicating whether rehydration process is done.
 */
export default function <StoresType extends RehydratableStoreType[]>(
  stores: StoresType,
  options?: UseRehydrateOptionsType
): boolean {
  const [isRehydrated, setIsRehydrated] = useState(false)

  const onError = useRef(options?.onError)
  onError.current = options?.onError

  // The latest stores, read by the effect, which runs only when the names change.
  const latestStores = useRef(stores)
  latestStores.current = stores

  const storesKey = Array.isArray(stores)
    ? stores.map((store) => store.getState().name).join('\u0000')
    : undefined

  useEffect(() => {
    const current = latestStores.current
    validateUseRehydrate(current)

    let active = true
    rehydrateStores(current).then(({ errors }) => {
      if (!active) return
      if (errors.length) onError.current?.(errors)
      setIsRehydrated(true)
    })

    return () => {
      active = false
    }
  }, [storesKey])

  return isRehydrated
}
