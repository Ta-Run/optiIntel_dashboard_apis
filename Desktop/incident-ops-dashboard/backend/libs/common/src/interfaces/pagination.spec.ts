import { parsePaginationQuery, buildPaginationMeta } from './pagination.interface';

describe('Pagination', () => {
  it('parsePaginationQuery should default to page 1 limit 20', () => {
    const result = parsePaginationQuery(undefined, undefined);
    expect(result).toEqual({ page: 1, limit: 20, skip: 0 });
  });

  it('parsePaginationQuery should cap limit at 100', () => {
    const result = parsePaginationQuery(2, 500);
    expect(result.limit).toBe(100);
    expect(result.skip).toBe(100);
  });

  it('buildPaginationMeta should calculate totalPages', () => {
    expect(buildPaginationMeta(1, 20, 45)).toEqual({
      page: 1,
      limit: 20,
      total: 45,
      totalPages: 3,
    });
  });
});
