<!-- BEGIN:turborepo-agent-rules -->

# This is NOT the Turborepo you know

Turborepo configuration, task behavior, and CLI commands can vary between installed versions and may differ from your training data. Resolve the `turbo` package from this file's directory or relevant workspace; in monorepos, it may not be visible from the repository root. For example, run `node -p "require.resolve('turbo/package.json')"` from a workspace that depends on `turbo`.

Read `docs/README.md` inside that installed package first, then read the relevant pages from its `docs/` directory before changing Turborepo configuration or commands. Heed deprecation notices. These bundled docs match the installed package version and are available without network access.

This block is written and re-added by `turbo` before repository-scoped commands when an AI agent is detected. In the Turborepo source repository, its template is defined in `crates/turborepo-cli/src/cli/agent_guidance.rs`. Removing the managed block while updates are enabled means a later qualifying invocation will add it again. Set `"agentGuidance": false` in the root `turbo.json` or `turbo.jsonc` to opt out; this does not remove an existing block. Keep the block committed with your work to avoid an uncommitted change on the next agent invocation.
<!-- END:turborepo-agent-rules -->

# Repository setup

This TurboRepo repository contains several packages used for building applications. These packages also implement each other.  
All code within `packages/<package>/src/components/ui` is automatically generated and should not be altered except for small and explicit changes. This code should also not be reviewed unless it has been altered from the `shadcn-vue`-provided default.

# Testing components with Storybook

When creating or changing a component in `packages/ui`:

1. Add or update stories in a `<Component>.stories.ts` next to the component. Test behavior (events, attributes, focus, form interaction) in the story's `play` function using `expect`, `fn` and `userEvent` from Storybook.
2. Run the story tests with `pnpm --dir packages/ui test`. They run in headless Chromium and don't need a running Storybook. If the browser is missing, ask the user to run `pnpm --dir packages/ui exec playwright install chromium`.
3. Check the result visually in Claude's own Storybook on port 6007 (port 6006 is the user's, leave it alone). Start it with the `storybook-claude` configuration from `.claude/launch.json` (`preview_start`), or, if no preview tool is available, by running this from the repository root:

    ```bash
    pnpm --dir packages/ui exec storybook dev -p 6007 --host 127.0.0.1 --exact-port --ci --disable-telemetry --no-version-updates
    ```

4. Open the affected stories at `http://localhost:6007/?path=/story/<story-id>`, take a screenshot and check both the rendering and the Interactions tab. Story IDs are listed at `http://localhost:6007/index.json`.
5. Stop the Storybook instance when done.
