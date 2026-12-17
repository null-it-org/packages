import { useDeleteRequest } from '../../composables/UseDeleteRequest';
import { CommunicationError } from '../../errors/CommunicationError';
import { describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';

const testUrl = 'http://localhost';
const requestData = { test: 'hoi' };

describe('DELETE request', () => {
  it('performs a request', async () => {
    const { statusCode, data } = await useDeleteRequest<{ args: typeof requestData }>(`${testUrl}/delete`, {
      data: ref(requestData),
    });
    await vi.waitFor(() => {
      expect(statusCode.value).toBe(200);
      expect(data.value?.args.test).toBe('hoi');
    });
  });

  it.each([404, 422, 500])('handles fetch %i errors', async (status: number) => {
    const { error } = await useDeleteRequest(`${testUrl}/status/${status}`);
    await vi.waitFor(() => {
      expect(error.value).toBeInstanceOf(CommunicationError);
      expect(error.value.statusCode).toBe(status);
    });
  });
});
