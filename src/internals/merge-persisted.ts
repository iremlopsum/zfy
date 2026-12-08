import type { StoreType } from '../types'

const isPlainObject = (value: unknown): value is Record<string, unknown> => {
  if (Object.prototype.toString.call(value) !== '[object Object]') return false
  const prototype = Object.getPrototypeOf(value)
  return prototype === Object.prototype || prototype === null
}

/**
 * Merges `persisted` over `initial`: plain objects merge key by key at every depth, and anything
 * else (arrays, dates, primitives) comes from `persisted` as a whole.
 */
export function deepMerge(initial: unknown, persisted: unknown): unknown {
  if (!isPlainObject(initial) || !isPlainObject(persisted)) return persisted

  const merged: Record<string, unknown> = { ...initial }
  for (const key of Object.keys(persisted)) {
    merged[key] = deepMerge(initial[key], persisted[key])
  }
  return merged
}

/**
 * What zfy saves by default: only `data`. The name, `update` and `reset` come from the code.
 */
export const partializeData = <StoreDataType>(
  state: StoreType<StoreDataType>
): Pick<StoreType<StoreDataType>, 'data'> => ({ data: state.data })

/**
 * zfy's default `merge` for persisted stores: the saved `data` merged over the store's current
 * (initial) data, so a field added to the initial data after the last save keeps its initial value
 * instead of disappearing. zustand's default replaces `data` as a whole.
 *
 * Also reads what zfy 1.x saved, which included `name`.
 */
export const mergePersistedData = <StoreDataType>(
  persisted: unknown,
  current: StoreType<StoreDataType>
): StoreType<StoreDataType> => {
  const data = isPlainObject(persisted) ? persisted.data : undefined
  if (data === undefined) return current

  return {
    ...current,
    data: deepMerge(current.data, data) as StoreDataType,
  }
}
