"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.configuration = configuration;
function configuration() {
    return {
        nodeEnv: process.env.NODE_ENV || 'development',
        port: parseInt(process.env.PORT || '4500', 10),
        apiPrefix: process.env.API_PREFIX || 'api/v1',
        serviceName: process.env.SERVICE_NAME || 'api-gateway',
        database: {
            url: process.env.DATABASE_URL,
        },
        redis: {
            url: process.env.REDIS_URL || 'redis://localhost:6379',
        },
        jwt: {
            secret: process.env.JWT_SECRET || 'dev-secret-change-in-production',
            expiresIn: process.env.JWT_EXPIRES_IN || '24h',
        },
        aws: {
            region: process.env.AWS_REGION || 'us-east-1',
            accessKeyId: process.env.AWS_ACCESS_KEY_ID,
            secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
            s3Bucket: process.env.AWS_S3_BUCKET || 'incident-ops-files',
        },
        sqs: {
            fileUploadedQueueUrl: process.env.SQS_FILE_UPLOADED_QUEUE_URL,
            fileValidationQueueUrl: process.env.SQS_FILE_VALIDATION_QUEUE_URL,
            fileProcessingQueueUrl: process.env.SQS_FILE_PROCESSING_QUEUE_URL,
            incidentQueueUrl: process.env.SQS_INCIDENT_QUEUE_URL,
            notificationQueueUrl: process.env.SQS_NOTIFICATION_QUEUE_URL,
        },
        upload: {
            maxFileSizeMb: parseInt(process.env.MAX_FILE_SIZE_MB || '50', 10),
            allowedExtensions: (process.env.ALLOWED_FILE_EXTENSIONS || 'csv,json,xlsx,pdf,xml,txt')
                .split(',')
                .map((e) => e.trim().toLowerCase()),
        },
        retry: {
            maxAttempts: parseInt(process.env.MAX_RETRY_ATTEMPTS || '5', 10),
        },
        rateLimit: {
            ttl: parseInt(process.env.RATE_LIMIT_TTL || '60', 10),
            max: parseInt(process.env.RATE_LIMIT_MAX || '100', 10),
        },
        cors: {
            origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
        },
        logging: {
            level: process.env.LOG_LEVEL || 'info',
        },
    };
}
//# sourceMappingURL=configuration.js.map