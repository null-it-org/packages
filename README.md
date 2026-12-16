# Packages

A Turborepo monorepo with shared packages for building Vue applications.

| Package                      | Name                   | Contents                                                                          |
| ---------------------------- | ---------------------- | --------------------------------------------------------------------------------- |
| `packages/ui`                | `ui`                   | Vue 3 component library built on shadcn-vue, documented and tested with Storybook |
| `packages/config-eslint`     | `@packages/eslint`     | ESLint configs for packages, Vite, Nuxt and Laravel                               |
| `packages/config-prettier`   | `@packages/prettier`   | Prettier config                                                                   |
| `packages/config-typescript` | `@packages/typescript` | Shared tsconfigs                                                                  |

## Development

Requires Node 24 and pnpm 11.

```sh
pnpm install
pnpm dev          # Storybook on http://localhost:6006
pnpm build
pnpm lint
pnpm check-types
pnpm test         # needs Playwright's Chromium: pnpm --filter ui exec playwright install chromium
```
