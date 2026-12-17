import { useGetRequest } from '../../composables/UseGetRequest';
import { CommunicationError } from '../../errors/CommunicationError';
import { promiseTimeout } from '@vueuse/core';
import { describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';

const testUrl = 'http://localhost';
const requestData = { test: 'hoi' };

describe('GET request', () => {
  describe('Basics', () => {
    it('performs a request', async () => {
      const { statusCode, data } = await useGetRequest<{ args: typeof requestData }>(`${testUrl}/get`, {
        data: ref(requestData),
      });

      await vi.waitFor(() => {
        expect(data.value?.args.test).toBe('hoi');
        expect(statusCode.value).toBe(200);
      });
    });

    it('handles filters', async () => {
      const { statusCode, data } = await useGetRequest<{ args: Record<string, string> }>(`${testUrl}/get`, {
        filters: ref({ test: 'hoi', test2: ['a', 'b'] }),
      });
      await vi.waitFor(() => {
        expect(statusCode.value).toBe(200);
        expect(data.value?.args['filter[test]']).toBe('hoi');
        expect(data.value?.args['filter[test2]']).toBe('a,b');
      });
    });

    it('handles includes', async () => {
      const { statusCode, data } = await useGetRequest<{ args: Record<string, string> }>(`${testUrl}/get`, {
        includes: ref(['test', 'test2']),
      });
      await vi.waitFor(() => {
        expect(statusCode.value).toBe(200);
        expect(data.value?.args.include).toBe('test,test2');
      });
    });

    it('handles sorts', async () => {
      const { statusCode, data } = await useGetRequest<{ args: Record<string, string> }>(`${testUrl}/get`, {
        sorts: ref(['test', 'test2']),
      });
      await vi.waitFor(() => {
        expect(statusCode.value).toBe(200);
        expect(data.value?.args.sort).toBe('test,test2');
      });
    });

    it('handles sorts and includes and filters', async () => {
      const { statusCode, data } = await useGetRequest<{ args: Record<string, string> }>(`${testUrl}/get`, {
        sorts: ref(['test', 'test2']),
        filters: ref({ hallo: 'test' }),
        includes: ref(['hoi']),
      });
      await vi.waitFor(() => {
        expect(statusCode.value).toBe(200);
        expect(data.value?.args.sort).toBe('test,test2');
        expect(data.value?.args.include).toBe('hoi');
        expect(data.value?.args['filter[hallo]']).toBe('test');
      });
    });

    it('handles empty sorts', async () => {
      const { statusCode, data } = await useGetRequest<{ args: Record<string, string> }>(`${testUrl}/get`, {
        sorts: ref([]),
      });
      await vi.waitFor(() => {
        expect(statusCode.value).toBe(200);
        expect(data.value?.args.sort).toBeUndefined();
      });
    });

    it('handles empty includes', async () => {
      const { statusCode, data } = await useGetRequest<{ args: Record<string, string> }>(`${testUrl}/get`, {
        includes: ref([]),
      });
      await vi.waitFor(() => {
        expect(statusCode.value).toBe(200);
        expect(data.value?.args.include).toBeUndefined();
      });
    });
  });

  describe('Headers', () => {
    it('requests json response', async () => {
      const { statusCode, data } = await useGetRequest<{ headers: Record<string, string> }>(`${testUrl}/headers`);

      await vi.waitFor(() => {
        expect(statusCode.value).toBe(200);
        expect(data.value?.headers['accept']).toBe('Application/Json');
      });
    });
  });

  describe('Error handling', () => {
    it.each([404, 422, 500])('handles fetch %i errors', async (status: number) => {
      const { error } = await useGetRequest(`${testUrl}/status/${status}`);
      await vi.waitFor(() => {
        expect(error.value.statusCode).toBe(status);
        expect(error.value).toBeInstanceOf(CommunicationError);
      });
    });

    it('handles aborted requests', async () => {
      const { isFetching, error, abort } = useGetRequest(`${testUrl}/delay/300`);
      setTimeout(() => {
        abort();
      }, 10);
      await vi.waitFor(
        () => {
          expect(error.value?.stack).includes('AbortError');
          expect(error.value?.statusCode).toBeUndefined();
          expect(isFetching.value).toBe(false);
        },
        { timeout: 1000 },
      );
    });
  });

  describe('Data updates', () => {
    it('handles url changes', async () => {
      const url = ref(`${testUrl}/1`);
      const { data } = useGetRequest<{ path: string }>(url, { refetch: true });
      await vi.waitFor(() => {
        expect(data.value?.path).toBe('/1');
      });
      url.value = `${testUrl}/2`;
      await vi.waitFor(() => {
        expect(data.value?.path).toBe('/2');
      });
    });

    it('handles data changes', async () => {
      const currentPage = ref(1);
      const props = { perPage: 10 };
      const input = ref({
        page: currentPage,
        per_page: props.perPage,
      });
      const { statusCode, data } = await useGetRequest<{ args: typeof input.value }>(`${testUrl}/get`, {
        data: input,
        refetch: true,
      });
      await vi.waitFor(() => {
        expect(data.value?.args.page).toBe('1');
        expect(data.value?.args.per_page).toBe('10');
        expect(statusCode.value).toBe(200);
      });
      currentPage.value = 2;
      await vi.waitFor(() => {
        expect(data.value?.args.page).toBe('2');
        expect(data.value?.args.per_page).toBe('10');
        expect(statusCode.value).toBe(200);
      });
    });

    it('handles changing sorts to empty array', async () => {
      const sorts = ref(['-name']);
      const { statusCode, data } = await useGetRequest<{ args: { sort: string } }>(`${testUrl}/get`, {
        refetch: true,
        sorts,
      });
      await vi.waitFor(() => {
        expect(data.value?.args.sort).toBe('-name');
        expect(statusCode.value).toBe(200);
      });
      sorts.value = [];
      await vi.waitFor(() => {
        expect(data.value?.args.sort).toBeUndefined();
        expect(statusCode.value).toBe(200);
      });
    });

    it('handles quick successive data changes', async () => {
      const filters = ref({ name: 'test' });
      const { statusCode, data } = await useGetRequest<{ args: { 'filter[name]': string } }>(`${testUrl}/get`, {
        refetch: true,
        filters,
      });

      await vi.waitFor(() => {
        expect(data.value?.args['filter[name]']).toBe('test');
        expect(statusCode.value).toBe(200);
      });

      filters.value.name = 'test1';
      await promiseTimeout(1);
      filters.value.name = 'test12';
      await promiseTimeout(1);
      filters.value.name = 'test123';
      await promiseTimeout(1);
      filters.value.name = 'test1234';

      await vi.waitFor(() => {
        expect(data.value?.args['filter[name]']).toBe('test1234');
        expect(statusCode.value).toBe(200);
      });
    });
  });
});
