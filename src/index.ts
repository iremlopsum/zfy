// `@iremlopsum/zfy`: zfy stores without any UI framework. Nothing imported from here loads React,
// so it runs on a server, in a worker or in a script. Framework bindings live in their own entry
// points (`@iremlopsum/zfy/react`) and wrap these stores, so adding one never touches this one.
export { default as createStore } from './create-store'
export { default as rehydrateStores } from './rehydrate-stores'
export { shallow } from 'zustand/vanilla/shallow'
export * from './types'
