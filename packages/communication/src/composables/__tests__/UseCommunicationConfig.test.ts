import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp, defineComponent, h, ref, type App } from 'vue';
import communication, {
  CommunicationError,
  useDeleteRequest,
  useGetRequest,
  usePatchRequest,
  usePostRequest,
  usePutRequest,
  type CommunicationPluginOptions,
} from '../../index';

const testUrl = 'http://localhost';

type HeadersResponse = { headers: Record<string, string> };

const apps: App[] = [];

afterEach(() => {
  apps.splice(0).forEach(app => app.unmount());
});

function withPlugin<T>(composable: () => T, options?: Partial<CommunicationPluginOptions>): T {
  let result!: T;
  const app = createApp(
    defineComponent(() => {
      result = composable();
      return () => h('div');
    }),
  );
  app.use(communication, options);
  app.mount(document.createElement('div'));
  apps.push(app);
  return result;
}

describe('plugin', () => {
  it('adds global headers to requests', async () => {
    const { data } = withPlugin(() => useGetRequest<HeadersResponse>(`${testUrl}/headers`), {
      globalHeaders: { 'X-Global': 'yes' },
    });
    await vi.waitFor(() => {
      expect(data.value?.headers['x-global']).toBe('yes');
    });
  });

  it('calls onFetchError with a CommunicationError', async () => {
    const onFetchError = vi.fn<CommunicationPluginOptions['onFetchError']>(context => context);
    const { error } = withPlugin(() => useGetRequest(`${testUrl}/status/500`), { onFetchError });
    await vi.waitFor(() => {
      expect(onFetchError).toHaveBeenCalledOnce();
      expect(error.value).toBeInstanceOf(CommunicationError);
    });
    expect(onFetchError.mock.calls[0]?.[1].statusCode).toBe(500);
  });

  it('lets onFetchError replace the response data', async () => {
    const { data } = withPlugin(() => useGetRequest(`${testUrl}/status/500`), {
      onFetchError: context => ({ ...context, data: 'fallback' }),
    });
    await vi.waitFor(() => {
      expect(data.value).toBe('fallback');
    });
  });

  it.each([undefined, {}, { onFetchError: undefined }])('works with options %o', async options => {
    const { error } = withPlugin(
      () => useGetRequest(`${testUrl}/status/404`),
      options as Partial<CommunicationPluginOptions>,
    );
    await vi.waitFor(() => {
      expect(error.value).toBeInstanceOf(CommunicationError);
    });
  });
});

describe('request options', () => {
  it('sends per-request headers', async () => {
    const { data } = useGetRequest<HeadersResponse>(`${testUrl}/headers`, { headers: { 'X-Custom': 'abc' } });
    await vi.waitFor(() => {
      expect(data.value?.headers['x-custom']).toBe('abc');
    });
  });

  it('prefers per-request headers over global headers', async () => {
    const { data } = withPlugin(
      () => useGetRequest<HeadersResponse>(`${testUrl}/headers`, { headers: { 'X-Custom': 'request' } }),
      { globalHeaders: { 'X-Custom': 'global' } },
    );
    await vi.waitFor(() => {
      expect(data.value?.headers['x-custom']).toBe('request');
    });
  });

  it.each([useGetRequest, useDeleteRequest])('omits null and undefined query parameters (%o)', async request => {
    const { data } = request<{ args: Record<string, string> }>(`${testUrl}/query`, {
      data: ref({ empty: null, missing: undefined, zero: 0, no: false }),
    });
    await vi.waitFor(() => {
      expect(data.value?.args).toEqual({ zero: '0', no: 'false' });
    });
  });

  it('does not perform a request when immediate is false', async () => {
    const { execute, statusCode } = useDeleteRequest(`${testUrl}/delete`, { immediate: false });
    await new Promise(resolve => setTimeout(resolve, 50));
    expect(fetch).not.toHaveBeenCalled();
    await execute();
    expect(statusCode.value).toBe(200);
  });
});

describe.each([
  ['POST', usePostRequest],
  ['PUT', usePutRequest],
  ['PATCH', usePatchRequest],
])('%s', (method, request) => {
  it('follows a reactive url', async () => {
    const url = ref(`${testUrl}/1`);
    const { data } = request<{ path: string }>(url, { refetch: true });
    await vi.waitFor(() => {
      expect(data.value?.path).toBe('/1');
    });
    url.value = `${testUrl}/2`;
    await vi.waitFor(() => {
      expect(data.value?.path).toBe('/2');
    });
  });

  it('exposes the response body on the error', async () => {
    const { error } = request(`${testUrl}/status/422`);
    await vi.waitFor(() => {
      expect(error.value).toBeInstanceOf(CommunicationError);
    });
    expect((error.value as CommunicationError).data).toEqual({ status: '422' });
    expect((error.value as CommunicationError).message).toBe(
      `Failed ${method} to "${testUrl}/status/422" with status code 422`,
    );
  });
});
