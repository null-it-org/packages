import { usePostRequest } from '../../composables/UsePostRequest';
import { CommunicationError } from '../../errors/CommunicationError';
import { describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';

const testUrl = 'http://localhost';
const requestData = { test: 'hoi' };

describe('POST request', () => {
  it('performs a request', async () => {
    const { statusCode, data } = await usePostRequest<{ json: typeof requestData }>(`${testUrl}/post`, {
      data: ref(requestData),
    });
    await vi.waitFor(() => {
      expect(data.value?.json.test).toBe('hoi');
      expect(statusCode.value).toBe(200);
    });
  });

  it.each([404, 422, 500])('handles fetch %i errors', async (status: number) => {
    const { error } = await usePostRequest(`${testUrl}/status/${status}`);
    await vi.waitFor(() => {
      expect(error.value).toBeInstanceOf(CommunicationError);
      expect(error.value.statusCode).toBe(status);
    });
  });

  it('handles request data changes', async () => {
    const inputData = ref(requestData);
    const { data } = usePostRequest<{ json: typeof requestData }>(`${testUrl}/post`, {
      refetch: true,
      data: inputData,
    });
    await vi.waitFor(() => {
      expect(data.value?.json.test).toBe('hoi');
    });
    inputData.value = { test: 'doei' };
    await vi.waitFor(() => {
      expect(data.value?.json.test).toBe('doei');
    });
  });
});
