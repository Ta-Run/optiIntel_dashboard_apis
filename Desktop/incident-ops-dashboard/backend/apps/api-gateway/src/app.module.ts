import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { LoggerModule } from 'nestjs-pino';
import { ConfigService } from '@nestjs/config';
import { TerminusModule } from '@nestjs/terminus';
import { AppConfigModule } from '@app/config';
import { DatabaseModule } from '@app/database';
import {
  CorrelationIdMiddleware,
  ResponseInterceptor,
  CorrelationIdInterceptor,
} from '@app/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { HealthController } from './health/health.controller';
import { HealthService } from './health/health.service';
import { FilesModule } from './files/files.module';
import { IncidentsModule } from './incidents/incidents.module';
import { JobsModule } from './jobs/jobs.module';
import { DlqModule } from './dlq/dlq.module';
import { AuditModule } from './audit/audit.module';
import { OperationsModule } from './operations/operations.module';
import { ReportsModule } from './reports/reports.module';
import { NotificationsModule } from './notifications/notifications.module';
import { SearchModule } from './search/search.module';

@Module({
  imports: [
    AppConfigModule,
    DatabaseModule,
    TerminusModule,
    FilesModule,
    IncidentsModule,
    JobsModule,
    DlqModule,
    AuditModule,
    OperationsModule,
    ReportsModule,
    NotificationsModule,
    SearchModule,
    LoggerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        pinoHttp: {
          level: config.get<string>('logging.level', 'info'),
          transport:
            config.get<string>('nodeEnv') !== 'production'
              ? { target: 'pino-pretty', options: { singleLine: true } }
              : undefined,
          customProps: (req) => ({
            correlationId: req.headers['x-correlation-id'],
            service: config.get<string>('serviceName', 'api-gateway'),
          }),
          autoLogging: {
            ignore: (req) => req.url === '/api/v1/health',
          },
        },
      }),
    }),
  ],
  controllers: [HealthController],
  providers: [
    HealthService,
    { provide: APP_INTERCEPTOR, useClass: CorrelationIdInterceptor },
    { provide: APP_INTERCEPTOR, useClass: ResponseInterceptor },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(CorrelationIdMiddleware).forRoutes('*');
  }
}
