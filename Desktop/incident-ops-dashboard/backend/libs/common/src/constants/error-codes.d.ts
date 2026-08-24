export declare const ErrorCodes: {
    readonly VALIDATION_ERROR: "VALIDATION_ERROR";
    readonly NOT_FOUND: "NOT_FOUND";
    readonly UNAUTHORIZED: "UNAUTHORIZED";
    readonly FORBIDDEN: "FORBIDDEN";
    readonly CONFLICT: "CONFLICT";
    readonly RATE_LIMIT_EXCEEDED: "RATE_LIMIT_EXCEEDED";
    readonly INTERNAL_ERROR: "INTERNAL_ERROR";
    readonly FILE_NOT_FOUND: "FILE_NOT_FOUND";
    readonly FILE_TOO_LARGE: "FILE_TOO_LARGE";
    readonly UNSUPPORTED_FORMAT: "UNSUPPORTED_FORMAT";
    readonly DUPLICATE_FILE: "DUPLICATE_FILE";
    readonly INCIDENT_NOT_FOUND: "INCIDENT_NOT_FOUND";
    readonly DLQ_NOT_FOUND: "DLQ_NOT_FOUND";
};
export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes];
