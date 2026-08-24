import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Logger } from 'nestjs-pino';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { GlobalExceptionFilter } from '@app/common';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });

  const configService = app.get(ConfigService);
  const port = configService.get<number>('port', 4500);
  const apiPrefix = configService.get<string>('apiPrefix', 'api/v1');
  const corsOrigin = configService.get<string>('cors.origin', 'http://localhost:5173');
  const nodeEnv = configService.get<string>('nodeEnv', 'development');

  app.useLogger(app.get(Logger));
  app.use(helmet());
  app.enableCors({ origin: corsOrigin, credentials: true });
  app.setGlobalPrefix(apiPrefix);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  app.useGlobalFilters(new GlobalExceptionFilter());

  // Swagger — auto-generated API docs for frontend developers and interview demos
  const swaggerConfig = new DocumentBuilder()
    .setTitle('Incident & File Operations Platform')
    .setDescription('REST API for file processing, incidents, DLQ, and operations monitoring')
    .setVersion('1.0')
    .addBearerAuth()
    .addTag('Health', 'Service health checks')
    .addTag('Auth', 'Authentication (Phase 2)')
    .addTag('Files', 'File upload and management (Phase 3)')
    .addTag('Incidents', 'Incident management (Phase 6)')
    .addTag('Jobs', 'Processing jobs (Phase 5)')
    .addTag('DLQ', 'Dead letter queue (Phase 7)')
    .addTag('Audit Logs', 'Audit trail (Phase 9)')
    .addTag('Operations', 'Service monitoring (Phase 9)')
    .addTag('Reports', 'Analytics and reports (Phase 9)')
    .addTag('Notifications', 'User notifications (Phase 9)')
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, document);

  await app.listen(port);

  const logger = app.get(Logger);
  logger.log(`API Gateway running on http://localhost:${port}/${apiPrefix}`);
  logger.log(`Swagger docs at http://localhost:${port}/docs`);
  logger.log(`Environment: ${nodeEnv}`);
}

bootstrap();
