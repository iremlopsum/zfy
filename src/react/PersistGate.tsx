import React, { useEffect, memo } from 'react'

import useRehydrate from './use-rehydrate'
import { validatePersistGate } from '../internals/validations'

import type { RehydratableStoreType, RehydrateErrorType } from '../types'

interface PropsType<StoresType> {
  children: JSX.Element | JSX.Element[] | (() => JSX.Element)
  loader?: JSX.Element | (() => JSX.Element)
  stores: StoresType
  onError?: (errors: RehydrateErrorType[]) => void
}

/**
 * Component that renders a loader while all the provided persisted stores get rehydrated.
 * @prop stores - Array containing all the zustand stores to rehydrate.
 * @prop children -  React element to render once rehydration is completed.
 * @prop loader - Optional. Loader component to display.
 * @prop onError - Optional. Called with the stores that failed to hydrate. The children still
 *   render, and those stores keep their current data.
 */
const PersistGate = <StoresType extends RehydratableStoreType[]>({
  stores,
  loader,
  onError,
  children,
}: PropsType<StoresType>): JSX.Element | null => {
  useEffect(() => {
    validatePersistGate(stores)
  }, [stores])

  const isRehydrated = useRehydrate<StoresType>(stores, { onError })

  return (
    <>
      {isRehydrated
        ? typeof children === 'function'
          ? children()
          : children
        : typeof loader === 'function'
        ? loader()
        : loader || null}
    </>
  )
}

export default memo(PersistGate)
