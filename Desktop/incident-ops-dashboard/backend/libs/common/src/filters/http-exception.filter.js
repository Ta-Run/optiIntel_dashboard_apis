"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var GlobalExceptionFilter_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.GlobalExceptionFilter = void 0;
const common_1 = require("@nestjs/common");
const error_codes_1 = require("../constants/error-codes");
let GlobalExceptionFilter = GlobalExceptionFilter_1 = class GlobalExceptionFilter {
    constructor() {
        this.logger = new common_1.Logger(GlobalExceptionFilter_1.name);
    }
    catch(exception, host) {
        const ctx = host.switchToHttp();
        const response = ctx.getResponse();
        const request = ctx.getRequest();
        const requestId = request.headers['x-request-id'] ||
            request.headers['x-correlation-id'] ||
            'unknown';
        let status = common_1.HttpStatus.INTERNAL_SERVER_ERROR;
        let code = error_codes_1.ErrorCodes.INTERNAL_ERROR;
        let message = 'An unexpected error occurred';
        if (exception instanceof common_1.HttpException) {
            status = exception.getStatus();
            const exceptionResponse = exception.getResponse();
            if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
                const body = exceptionResponse;
                code = body.code || this.statusToCode(status);
                message = Array.isArray(body.message)
                    ? body.message.join(', ')
                    : body.message || exception.message;
            }
            else {
                message = exception.message;
                code = this.statusToCode(status);
            }
        }
        if (status >= 500) {
            this.logger.error({ requestId, err: exception instanceof Error ? exception.stack : exception }, message);
        }
        const errorResponse = {
            success: false,
            error: { code, message },
            requestId,
        };
        response.status(status).json(errorResponse);
    }
    statusToCode(status) {
        switch (status) {
            case common_1.HttpStatus.NOT_FOUND:
                return error_codes_1.ErrorCodes.NOT_FOUND;
            case common_1.HttpStatus.UNAUTHORIZED:
                return error_codes_1.ErrorCodes.UNAUTHORIZED;
            case common_1.HttpStatus.FORBIDDEN:
                return error_codes_1.ErrorCodes.FORBIDDEN;
            case common_1.HttpStatus.CONFLICT:
                return error_codes_1.ErrorCodes.CONFLICT;
            case common_1.HttpStatus.TOO_MANY_REQUESTS:
                return error_codes_1.ErrorCodes.RATE_LIMIT_EXCEEDED;
            case common_1.HttpStatus.BAD_REQUEST:
                return error_codes_1.ErrorCodes.VALIDATION_ERROR;
            default:
                return error_codes_1.ErrorCodes.INTERNAL_ERROR;
        }
    }
};
exports.GlobalExceptionFilter = GlobalExceptionFilter;
exports.GlobalExceptionFilter = GlobalExceptionFilter = GlobalExceptionFilter_1 = __decorate([
    (0, common_1.Catch)()
], GlobalExceptionFilter);
//# sourceMappingURL=http-exception.filter.js.map