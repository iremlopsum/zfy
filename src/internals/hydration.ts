/**
 * Records each persisted store's latest hydration, so every caller of `rehydrateStores` can wait
 * for the one already running instead of reading storage again.
 *
 * zustand's `persist.rehydrate()` doesn't reject when storage, parsing or migration fails: it hands
 * the error to `onRehydrateStorage` and leaves `hasHydrated()` false, and its finish listeners never
 * run. So `hasHydrated()`/`onFinishHydration` can't tell a caller that a failed hydration is over.
 * The persist middleware wraps `onRehydrateStorage` instead, and settles the recorded promise on
 * success and on error.
 *
 * Hydrations are keyed by the store's `persist` object, not the store: the hook from
 * `@iremlopsum/zfy/react` is a different object from the store it wraps, but both share `persist`.
 */
export type HydrationOutcomeType = { error?: unknown }

const hydrations = new WeakMap<object, Promise<HydrationOutcomeType>>()

/**
 * Starts recording a hydration of the store that owns `persist`. Returns the function that
 * settles it.
 */
export function startHydration(
  persist: object
): (outcome: HydrationOutcomeType) => void {
  let settle!: (outcome: HydrationOutcomeType) => void
  hydrations.set(
    persist,
    new Promise<HydrationOutcomeType>((resolve) => {
      settle = resolve
    })
  )
  return settle
}

/**
 * The latest recorded hydration of the store that owns `persist`, running or settled, if there is
 * one.
 */
export function getHydration(
  persist: object
): Promise<HydrationOutcomeType> | undefined {
  return hydrations.get(persist)
}
