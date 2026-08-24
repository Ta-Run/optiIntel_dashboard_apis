import { Injectable } from '@nestjs/common';
import { PrismaService } from '@app/database';
import { formatServiceName, toServiceStatus } from '../common/mappers';

@Injectable()
export class OperationsService {
  constructor(private readonly prisma: PrismaService) {}

  async getServices() {
    const services = await this.prisma.serviceHealth.findMany({
      orderBy: { serviceName: 'asc' },
    });

    return services.map((s) => ({
      id: s.serviceName,
      name: formatServiceName(s.serviceName),
      status: toServiceStatus(s.status),
      latency: s.latency ?? 0,
      errorRate: s.errorRate ?? 0,
      requests: s.requestCount,
      lastHealthCheck: s.lastHealthCheck.toISOString(),
      description: `${formatServiceName(s.serviceName)} health snapshot`,
    }));
  }
}
