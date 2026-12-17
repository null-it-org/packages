import { usePutRequest } from '../../composables/UsePutRequest';
import { CommunicationError } from '../../errors/CommunicationError';
import { describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';

const testUrl = 'http://localhost';
const requestData = { test: 'hoi' };

describe('PUT request', () => {
  it('performs a request', async () => {
    const { statusCode, data } = await usePutRequest<{ json: typeof requestData }>(`${testUrl}/put`, {
      data: ref(requestData),
    });
    await vi.waitFor(() => {
      expect(data.value?.json.test).toBe('hoi');
      expect(statusCode.value).toBe(200);
    });
  });

  it.each([404, 422, 500])('handles fetch %i errors', async (status: number) => {
    const { error } = await usePutRequest(`${testUrl}/status/${status}`);
    await vi.waitFor(() => {
      expect(error.value).toBeInstanceOf(CommunicationError);
      expect(error.value.statusCode).toBe(status);
    });
  });
});
