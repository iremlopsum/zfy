# API Reference

## Entry Points

| Import | What it holds | Needs React |
| --- | --- | --- |
| `@iremlopsum/zfy` | `createStore` for stores without a UI framework, `rehydrateStores`, `shallow`, and the types | No |
| `@iremlopsum/zfy/react` | `useStore` to read any zfy store, `createStore` as a React hook, `initStores`, `PersistGate`, `useRehydrate`, `rehydrateStores`, `shallow`, and the types | Yes |

React is an optional peer dependency: install it only if you import `@iremlopsum/zfy/react`. Bindings for other frameworks can be added later as their own entry points without changing the main one.

## Quick Start

### Creating a Store

```typescript
import { createStore } from '@iremlopsum/zfy/react'

interface UserData {
  name: string
  likes: number
  email: string
}

const userStore = createStore<UserData>('user', {
  name: 'John',
  likes: 0,
  email: 'john@example.com',
})
```

## Using Stores in Components

### Basic Usage with Selectors

The store hook accepts a selector function that receives the store's data directly:

```typescript
import userStore from './stores/user-store'

function MyComponent() {
  // Select a single value
  const likes = userStore((data) => data.likes)
  
  // Select multiple values
  const user = userStore((data) => ({
    name: data.name,
    email: data.email,
  }))
  
  // Select the entire state
  const allData = userStore((data) => data)
  
  return <div>Likes: {likes}</div>
}
```

### Updating Store Data

```typescript
import userStore from './stores/user-store'

// Get the update function
const updateUser = userStore.getState().update

// Update data using Immer's draft state
updateUser((data) => {
  data.likes += 1
})

// Multiple updates
updateUser((data) => {
  data.name = 'Jane'
  data.email = 'jane@example.com'
})
```

### Accessing Store State Outside React

```typescript
// Get current state
const currentState = userStore.getState()
console.log(currentState.data) // { name: 'John', likes: 0, email: '...' }

// Access specific values
const likes = userStore.getState().data.likes

// Reset store to initial state
userStore.getState().reset()
```

### Stores Without React

On a server, in a worker or in a script, import `createStore` from the main entry point. It takes the same arguments and options and holds the same state (`data`, `name`, `update`, `reset`); there's just no hook to call.

```typescript
import { createStore } from '@iremlopsum/zfy'

const userStore = createStore<UserData>('user', {
  name: 'John',
  likes: 0,
  email: 'john@example.com',
})

userStore.getState().update((data) => {
  data.likes += 1
})

const unsubscribe = userStore.subscribe((state) => {
  console.log(state.data.likes)
})
```

The same store can be read in React with `useStore` from `@iremlopsum/zfy/react` (see [Sharing a Store Between React and Other Code](#sharing-a-store-between-react-and-other-code)).

> **On a server, a store created at module level is shared by every request.** That's fine for data that belongs to the whole process, like a cache or an index. Don't keep one user's data in it on a server that handles many users: one request's `update()` would be visible to the next. Create those stores per request instead.

### Sharing a Store Between React and Other Code

`useStore` reads any zfy store in a component, including one from the main entry point. One store module can then be used by React and by code that doesn't use React:

```typescript
// stores/user.ts: no React here
import { createStore } from '@iremlopsum/zfy'
export const userStore = createStore('user', { name: 'John', likes: 0 })

// components/Likes.tsx
import { useStore } from '@iremlopsum/zfy/react'
import { userStore } from '../stores/user'

function Likes() {
  const likes = useStore(userStore, (data) => data.likes)
  return <div>Likes: {likes}</div>
}
```

`createStore` from `@iremlopsum/zfy/react` is the same store returned as a hook: `userStore(selector)` is `useStore(userStore, selector)`.

## Advanced Usage

### Using Multiple Stores with initStores

```typescript
import { initStores, createStore } from '@iremlopsum/zfy/react'

const userStore = createStore('user', { name: 'John', likes: 0 })
const settingsStore = createStore('settings', { theme: 'dark', notifications: true })

const { stores, useStores } = initStores<{
  user: { name: string; likes: number }
  settings: { theme: string; notifications: boolean }
}>([userStore, settingsStore])

// In your component
function MyComponent() {
  // Use the useStores hook with clean selector API
  const userName = useStores('user', (data) => data.name)
  const theme = useStores('settings', (data) => data.theme)
  
  return (
    <div>
      <p>{userName}</p>
      <p>Theme: {theme}</p>
    </div>
  )
}
```

### With Persistence

```typescript
import { createStore } from '@iremlopsum/zfy/react'
import { createJSONStorage } from 'zustand/middleware'

const userStore = createStore(
  'user',
  { name: 'John', likes: 0 },
  {
    persist: {
      storage: createJSONStorage(() => localStorage),
    },
  }
)

// Use in component with clean selector API
function MyComponent() {
  const likes = userStore((data) => data.likes)
  
  return <div>Likes: {likes}</div>
}
```

zfy saves only the store's `data`. On rehydrate, the saved `data` is merged over the initial data: plain objects merge key by key at every depth, and anything else (arrays, dates, numbers, strings) comes from storage as a whole. A field you add to the initial data in a later release therefore keeps its initial value for users who saved before it existed.

One consequence: a key that's in the initial data comes back on rehydrate, even if it had been deleted from the saved data. If your data is a map whose entries users delete, pass your own `merge`. Your own `partialize` and `merge` options replace zfy's defaults, and for changes that need more than a merge (a renamed field, a changed type), use zustand's `version` and `migrate` options:

```typescript
persist: {
  storage: createJSONStorage(() => localStorage),
  version: 2,
  migrate: (saved: any, version) => {
    if (version < 2) saved.data.fullName = saved.data.name
    return saved
  },
}
```

### With Logger Middleware

```typescript
const userStore = createStore(
  'user',
  { name: 'John', likes: 0 },
  {
    log: true, // Enable logging for debugging
  }
)
```

### With Custom Equality Function

A selector that returns a new object or array needs an equality function; without one, every read looks like a change. With one, a value equal to the previous keeps the previous reference, and the component re-renders only when it changes.

```typescript
import { shallow } from '@iremlopsum/zfy/react'

function MyComponent() {
  // Use custom equality function to optimize re-renders
  const user = userStore(
    (data) => ({ name: data.name, email: data.email }),
    shallow
  )
  
  return <div>{user.name}</div>
}
```

## Rehydration

A persisted store starts reading its storage when it's created (unless `skipHydration: true` is set). `PersistGate`, `useRehydrate`, `initStores().stores.rehydrate()` and `rehydrateStores` all wait for that read instead of starting another one, and start it themselves for stores created with `skipHydration`. Stores hydrate in parallel.

None of them fails or hangs when a store's storage can't be read: that store keeps its current data, and its error is reported. To read storage again on purpose, pass `{ force: true }`:

```typescript
import { rehydrateStores } from '@iremlopsum/zfy' // also exported from '@iremlopsum/zfy/react'

const { errors } = await rehydrateStores([userStore, settingsStore])
// errors: [{ name: 'user', error }] for each store that failed

await rehydrateStores([userStore], { force: true }) // reads storage again
```

## PersistGate Component

Wait for stores to rehydrate before rendering your app:

```typescript
import { PersistGate } from '@iremlopsum/zfy/react'

function App() {
  return (
    <PersistGate
      stores={[userStore, settingsStore]}
      loader={() => <div>Loading...</div>}
      onError={(errors) => reportError(errors)} // optional
    >
      <YourApp />
    </PersistGate>
  )
}
```

## useRehydrate Hook

Check rehydration status programmatically:

```typescript
import { useRehydrate } from '@iremlopsum/zfy/react'

function MyComponent() {
  // Hydrates once per set of stores, so an inline array is fine.
  const isRehydrated = useRehydrate([userStore, settingsStore], {
    onError: (errors) => reportError(errors), // optional
  })
  
  if (!isRehydrated) {
    return <div>Loading...</div>
  }
  
  return <div>App is ready!</div>
}
```

## Key API Changes (v2.0.0)

The main entry point no longer needs React. The React hooks and helpers moved to `@iremlopsum/zfy/react`:

```typescript
// Before
import { createStore, initStores, PersistGate, useRehydrate } from '@iremlopsum/zfy'

// Now
import { createStore, initStores, PersistGate, useRehydrate } from '@iremlopsum/zfy/react'
```

`createStore` from `@iremlopsum/zfy` now returns a store without the hook (what `@iremlopsum/zfy/vanilla` returned in 1.1). `@iremlopsum/zfy/vanilla` still works but is deprecated; import from `@iremlopsum/zfy` instead.

Also in 2.0.0:

- **New:** `useStore(store, selector, equalityFn?)` in `@iremlopsum/zfy/react` reads any zfy store, and `rehydrateStores` hydrates stores outside React. `shallow` is exported from both entry points.
- **Fixed:** the equality function passed to a store hook or `useStores` is used again. In 1.x it was ignored, and an object selector crashed with "Maximum update depth exceeded".
- **Changed:** `initStores().stores.rehydrate()` waits for each store's hydration instead of always reading storage again, hydrates stores in parallel, and resolves to `{ errors }` instead of `true`. Pass `{ force: true }` to read storage again.
- **Fixed:** `useRehydrate` and `PersistGate` no longer hydrate on every render, no longer hydrate a store twice, and no longer wait forever when a store fails. Both take an optional `onError`.
- **Changed:** `initStores` throws when two stores share a name.
- **Fixed:** persisted stores keep fields that were added to the initial data after the last save. Saved `data` is now merged over the initial data at every depth (see [With Persistence](#with-persistence)), and only `data` is saved. What 1.x saved still loads.
- **Fixed:** with `log: true`, each `update()` producer runs once. In 1.x it ran twice, repeating any side effects.
- **Packaging:** `react` must be 18 or newer (it was already required by zustand 5). `zustand` and `immer` are caret ranges, so they share your app's copies. `caniuse-lite` is no longer a dependency.
- **Types:** `CreateVanillaStoreType` is renamed to `ZfyStore`; the old name still works but is deprecated.

## Key API Changes (v1.0.0+)

### Cleaner Selector API

**Before:**
```typescript
// Old API required accessing .data twice
const likes = userStore((state) => state.data.likes)
const userName = useStores('user', (state) => state.data.name)
```

**Now:**
```typescript
// New API - selector receives data directly
const likes = userStore((data) => data.likes)
const userName = useStores('user', (data) => data.name)
```

The selector function now receives your store's data directly, eliminating the redundant `.data` access. The internal store structure remains unchanged - this is purely a more ergonomic API for consumers.

### What Didn't Change

```typescript
// Getting state outside React still uses .getState().data
const currentLikes = userStore.getState().data.likes

// Update function still works the same way
userStore.getState().update((data) => {
  data.likes += 1
})

// Reset still works the same
userStore.getState().reset()
```

## Type Safety

All APIs are fully typed with TypeScript:

```typescript
interface UserData {
  name: string
  likes: number
  email: string
}

const userStore = createStore<UserData>('user', initialData)

// TypeScript knows what's available in data
const likes = userStore((data) => data.likes) // ✅ Type: number
const invalid = userStore((data) => data.invalid) // ❌ TypeScript error
```

## Full Example

```typescript
import { createStore } from '@iremlopsum/zfy/react'

// Define your data type
interface CounterData {
  count: number
  lastUpdated: Date
}

// Create store with initial data
const counterStore = createStore<CounterData>('counter', {
  count: 0,
  lastUpdated: new Date(),
})

// Component using the store
function Counter() {
  // Clean selector API - data is passed directly
  const count = counterStore((data) => data.count)
  
  const increment = () => {
    counterStore.getState().update((data) => {
      data.count += 1
      data.lastUpdated = new Date()
    })
  }
  
  const reset = () => {
    counterStore.getState().reset()
  }
  
  return (
    <div>
      <h1>Count: {count}</h1>
      <button onClick={increment}>Increment</button>
      <button onClick={reset}>Reset</button>
    </div>
  )
}
```


