# Packages

A Turborepo monorepo with shared packages for building Vue applications.

| Package                      | Name                             | Contents                                                                          |
| ---------------------------- | -------------------------------- | --------------------------------------------------------------------------------- |
| `packages/ui`                | `@null-it-org/ui`                | Vue 3 component library built on shadcn-vue, documented and tested with Storybook |
| `packages/config-eslint`     | `@null-it-org/eslint-config`     | ESLint configs for packages, Vite, Nuxt and Laravel                               |
| `packages/config-prettier`   | `@null-it-org/prettier-config`   | Prettier config                                                                   |
| `packages/config-typescript` | `@null-it-org/typescript-config` | Shared tsconfigs                                                                  |

## Development

Requires Node 24 and pnpm 11.

```sh
pnpm install
pnpm dev          # Storybook on http://localhost:6006
pnpm build
pnpm lint
pnpm check-types
pnpm test         # needs Playwright's Chromium: pnpm --filter @null-it-org/ui exec playwright install chromium
```

## Generating packages

`turbo gen php-package` scaffolds a Laravel package in `packages/<name>`, based on [spatie/package-skeleton-laravel](https://github.com/spatie/package-skeleton-laravel). The generator lives in `turbo/generators`.

```sh
pnpm exec turbo gen php-package
```

It also adds a `release-<name>.yml` workflow and a changeset. PHP packages expose `test:php`, `lint:php`, `lint:check:php` and `check-types:php` tasks (Pest, Pint and PHPStan through Composer), which CI runs per package via `.github/workflows/php-package.yml`. Run `composer install` in the new package first.

## Releasing

Packages are versioned with [Changesets](https://github.com/changesets/changesets) and published to GitHub Packages.

1. In a PR that changes a package, run `pnpm changeset`, pick the bump and commit the generated file.
2. After it's merged, the `Version packages` workflow opens (or updates) a PR that bumps versions and writes changelogs. Merge it when you want to release.
3. Create a GitHub release. Each package's `release-*.yml` workflow builds, checks and publishes that package if its version isn't on the registry yet. Prereleases get the `next` dist-tag.
