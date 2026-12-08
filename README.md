<h1 align="center">
  <a href="https://iremlopsum.github.io/zfy" target="_blank" rel="noopener noreferrer">
    🧸 zfy
  </a>
</h1>

<h4 align="center">
  <strong>Useful helpers for state management with <a href="https://github.com/pmndrs/zustand" target="_blank" rel="noopener noreferrer">zustand</a>.</strong>
</h4>

<p align="center">
  <a href="https://github.com/iremlopsum/zfy/actions" target="_blank" rel="noopener noreferrer">
    <img src="https://github.com/iremlopsum/zfy/workflows/Test%20Suite/badge.svg?branch=main" alt="Current GitHub Actions build status" />
  </a>
  <a href="https://www.npmjs.org/package/@iremlopsum/zfy" target="_blank" rel="noopener noreferrer">
    <img src="https://badge.fury.io/js/%40iremlopsum%2Fzfy.svg" alt="npm version" height="18"/>
  </a>
  <a href="https://www.npmjs.org/package/@iremlopsum/zfy" target="_blank" rel="noopener noreferrer">
    <img src="https://img.shields.io/npm/dm/@iremlopsum/zfy.svg?maxAge=2592000" alt="Monthly npm downloads" />
  </a>
  <a href="https://github.com/iremlopsum/zfy/blob/main/CONTRIBUTING.md" target="_blank" rel="noopener noreferrer">
    <img src="https://img.shields.io/badge/PRs-welcome-brightgreen.svg" alt="PRs welcome!" />
  </a>
</p>

> **Note:** This is a maintained fork of [`@colorfy-software/zfy`](https://github.com/colorfy-software/zfy), originally created by [Charles Mangwa](https://github.com/CharlesMangwa) at [colorfy](https://colorfy.me).

## 🎯 Purpose

[zustand](https://github.com/pmndrs/zustand) is a library that keeps state management as simple as you would have always loved it to be. zfy has been built on top of it to provide a useful set of tools to make that experience even more delightful.

## 🏗️ Installation

```sh
yarn add @iremlopsum/zfy
```

or

```sh
npm install @iremlopsum/zfy
```

React is an optional peer dependency: you need it only for `@iremlopsum/zfy/react`.

## 🚀 Usage

```typescript
// In React: stores are hooks
import { createStore } from '@iremlopsum/zfy/react'

// Anywhere else (a server, a worker, a script): the same stores without React
import { createStore } from '@iremlopsum/zfy'
```

### Upgrading from 1.x

In 1.x, the main entry point was the React one. In 2.0, `@iremlopsum/zfy` has no React in it, and the React hooks and helpers moved to `@iremlopsum/zfy/react`:

```diff
- import { createStore, initStores, PersistGate, useRehydrate } from '@iremlopsum/zfy'
+ import { createStore, initStores, PersistGate, useRehydrate } from '@iremlopsum/zfy/react'
```

`createStore` from `@iremlopsum/zfy` still exists, but it returns a store that isn't a hook. In TypeScript, the compiler reports every place to change; in JavaScript, a missed import fails at runtime with "is not a function". See [Key API Changes (v2.0.0)](./API_REFERENCE.md#key-api-changes-v200) for everything else that changed.

## 📚 Documentation

- **[Live Demo](https://iremlopsum.github.io/zfy)** — Interactive example showcasing zfy features
- **[API Reference](./API_REFERENCE.md)** — Code examples and usage patterns

## 🤝 Contributing

Contributions are welcome! See the [contributing guide](CONTRIBUTING.md) to learn how to contribute to the repository and the development workflow.

## 🙏 Acknowledgments

This project is a fork of [`@colorfy-software/zfy`](https://github.com/colorfy-software/zfy), originally created by [Charles Mangwa](https://github.com/CharlesMangwa) and the team at [colorfy](https://colorfy.me). Thank you for the excellent foundation!

## 📰 License

MIT
