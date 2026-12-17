# @null-it/communication

Vue composables for HTTP requests (`useGetRequest`, `usePostRequest`, `usePutRequest`, `usePatchRequest`, `useDeleteRequest`), built on VueUse's `useFetch`.

## Installation

```bash
pnpm add @null-it/communication
```

Optionally register the plugin to set global headers or handle fetch errors:

```ts
import communication from '@null-it/communication';

app.use(communication, {
  globalHeaders: { 'X-Requested-With': 'XMLHttpRequest' },
  onFetchError: (context, error) => context,
});
```
