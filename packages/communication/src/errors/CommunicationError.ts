import type { RequestMethod } from '../types/RequestMethod';

export class CommunicationError extends Error {
  constructor(
    method: RequestMethod,
    url: string,
    public statusCode: number,
    public data: unknown,
  ) {
    super(`Failed ${method} to "${url}" with status code ${statusCode}`);
  }
}
