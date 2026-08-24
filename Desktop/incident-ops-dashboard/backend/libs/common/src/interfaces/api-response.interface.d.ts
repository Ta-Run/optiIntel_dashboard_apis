export interface ApiSuccessResponse<T = unknown> {
    success: true;
    data: T;
}
export interface ApiErrorBody {
    code: string;
    message: string;
}
export interface ApiErrorResponse {
    success: false;
    error: ApiErrorBody;
    requestId: string;
}
export type ApiResponse<T = unknown> = ApiSuccessResponse<T> | ApiErrorResponse;
