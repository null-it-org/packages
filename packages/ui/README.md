# ui

Vue 3 components built on [shadcn-vue](https://www.shadcn-vue.com).

## Usage

```ts
import ui from '@null-it-org/ui';
import 'ui/style.css';

app.use(ui);
```

Link buttons render a plain `<a>` by default. To use a router link, pass `resolveLink`:

```ts
import { RouterLink } from 'vue-router';

app.use(ui, {
  resolveLink: ({ href }) => ({ as: RouterLink, attrs: { to: href } }),
});
```

## Buttons

`BaseButton`, `DeleteButton`, `SubmitButton` and `SyncButton`.

- `type` defaults to `button`; `SubmitButton` uses `submit`.
- Passing `href` renders a link. A disabled link is rendered without an `href`.
- Icon-only buttons need an accessible name (`aria-label`). The preset buttons provide one by default.

## DropdownButton

A `BaseButton` that opens a menu of `options`. An option calls its `onClick` when selected, and is rendered through `resolveLink` when it has an `href`.

```vue
<DropdownButton
  label="Actions"
  :options="[
    { label: 'Edit', icon: 'mdi:pencil-outline', href: '/edit' },
    { label: 'Delete', icon: 'mdi:trash-can-outline', variant: 'destructive', onClick: remove },
  ]"
/>
```

## Scripts

- `pnpm dev`: Storybook
- `pnpm build`: library build in `dist/`
- `pnpm test`: story tests in headless Chromium
- `pnpm check-types`, `pnpm lint`
