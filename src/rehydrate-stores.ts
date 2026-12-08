import { getHydration } from './internals/hydration'

import type {
  RehydratableStoreType,
  RehydrateOptionsType,
  RehydrateResultType,
  RehydrateErrorType,
} from './types'

async function rehydrateStore(
  store: RehydratableStoreType,
  force: boolean
): Promise<RehydrateErrorType | undefined> {
  const { persist } = store
  if (!persist) return undefined

  const name = store.getState().name

  try {
    // The hydration persist started when the store was created, or an earlier call's.
    let hydration = force ? undefined : getHydration(persist)

    if (!hydration) {
      // `rehydrate()` records its hydration synchronously, before its first `await`. A store
      // whose middlewares hid it from zfy's persist middleware records nothing: then wait for
      // `rehydrate()` itself.
      const before = getHydration(persist)
      const running = Promise.resolve(persist.rehydrate())
      const recorded = getHydration(persist)

      if (recorded && recorded !== before) {
        // The recorded hydration carries the error; this rejects only when the store's own
        // callback throws again while handling it, which the record has already captured.
        running.catch(() => {})
        hydration = recorded
      } else {
        hydration = running.then(() => ({}))
      }
    }

    const { error } = await hydration
    return error === undefined ? undefined : { name, error }
  } catch (error) {
    // Only reached when the store's own `onRehydrateStorage` callback throws.
    return { name, error }
  }
}

/**
 * Makes sure every persisted store in `stores` has hydrated from its storage, and resolves when they
 * all have. A hydration that's running or done is reused, not repeated: pass `{ force: true }` to
 * read storage again. Stores hydrate in parallel. It never rejects: a store that fails keeps its
 * current data, and its error is in the result.
 * @param stores - Stores to hydrate. Stores without `persist` are skipped.
 * @param options - Optional. `force: true` reads storage again even if a store has hydrated.
 */
export default async function rehydrateStores(
  stores: RehydratableStoreType[],
  options?: RehydrateOptionsType
): Promise<RehydrateResultType> {
  const results = await Promise.all(
    stores.map((store) => rehydrateStore(store, options?.force ?? false))
  )

  return {
    errors: results.filter(
      (result): result is RehydrateErrorType => result !== undefined
    ),
  }
}
