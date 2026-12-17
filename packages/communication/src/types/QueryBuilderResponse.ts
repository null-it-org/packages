export type QueryBuilderResponse<T extends Record<string, unknown>> = {
  data: T[];
  path: string;
  // Page data
  current_page: number;
  per_page: number;
  last_page: number;
  // Entry counts
  from: number;
  to: number;
  total: number;
};
