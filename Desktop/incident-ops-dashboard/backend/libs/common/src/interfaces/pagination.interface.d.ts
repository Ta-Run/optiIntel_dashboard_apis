export interface PaginationQuery {
    page?: number;
    limit?: number;
}
export interface PaginationMeta {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}
export interface PaginatedResponse<T> {
    data: T[];
    meta: PaginationMeta;
}
export declare function buildPaginationMeta(page: number, limit: number, total: number): PaginationMeta;
export declare function parsePaginationQuery(page?: string | number, limit?: string | number): {
    page: number;
    limit: number;
    skip: number;
};
