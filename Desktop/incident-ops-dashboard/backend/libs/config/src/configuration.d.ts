export declare function configuration(): {
    nodeEnv: string;
    port: number;
    apiPrefix: string;
    serviceName: string;
    database: {
        url: string | undefined;
    };
    redis: {
        url: string;
    };
    jwt: {
        secret: string;
        expiresIn: string;
    };
    aws: {
        region: string;
        accessKeyId: string | undefined;
        secretAccessKey: string | undefined;
        s3Bucket: string;
    };
    sqs: {
        fileUploadedQueueUrl: string | undefined;
        fileValidationQueueUrl: string | undefined;
        fileProcessingQueueUrl: string | undefined;
        incidentQueueUrl: string | undefined;
        notificationQueueUrl: string | undefined;
    };
    upload: {
        maxFileSizeMb: number;
        allowedExtensions: string[];
    };
    retry: {
        maxAttempts: number;
    };
    rateLimit: {
        ttl: number;
        max: number;
    };
    cors: {
        origin: string;
    };
    logging: {
        level: string;
    };
};
export type AppConfig = ReturnType<typeof configuration>;
