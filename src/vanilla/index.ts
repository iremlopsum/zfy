// `@iremlopsum/zfy/vanilla`: zfy stores without React. Nothing imported from here loads React,
// so it runs on a server or in a worker with no React installed.
export { default as createStore } from './create-store'
export type {
  StoreType,
  CreateStoreOptionsType,
  CreateVanillaStoreType,
  ZfyMiddlewareType,
} from '../types'
