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

## Releasing

Publishing a GitHub release with a semver tag (e.g. `v1.2.3`) publishes every package to GitHub Packages with that version. Each package has its own `release-*.yml` workflow. Prereleases get the `next` dist-tag.

| Package                      | Published as                     |
| ---------------------------- | -------------------------------- |
| `packages/ui`                | `@null-it-org/ui`                |
| `packages/config-eslint`     | `@null-it-org/eslint-config`     |
| `packages/config-prettier`   | `@null-it-org/prettier-config`   |
| `packages/config-typescript` | `@null-it-org/typescript-config` |
