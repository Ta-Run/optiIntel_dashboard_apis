import { Injectable } from '@nestjs/common';
import { PrismaService } from '@app/database';

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  private periodStart(period: string): Date {
    const now = Date.now();
    const map: Record<string, number> = {
      today: 1,
      '7d': 7,
      '30d': 30,
    };
    const days = map[period] ?? 7;
    return new Date(now - days * 24 * 60 * 60 * 1000);
  }

  async getMetrics(period = '7d') {
    const since = this.periodStart(period);

    const [total, completed, failed, avgDuration, incidentsCreated, incidentsResolved, dlqCount] =
      await Promise.all([
        this.prisma.file.count({ where: { uploadedAt: { gte: since } } }),
        this.prisma.file.count({ where: { status: 'COMPLETED', uploadedAt: { gte: since } } }),
        this.prisma.file.count({ where: { status: 'FAILED', uploadedAt: { gte: since } } }),
        this.prisma.file.aggregate({
          where: { processingDuration: { not: null }, uploadedAt: { gte: since } },
          _avg: { processingDuration: true },
        }),
        this.prisma.incident.count({ where: { createdAt: { gte: since } } }),
        this.prisma.incident.count({ where: { status: 'RESOLVED', resolvedAt: { gte: since } } }),
        this.prisma.dLQMessage.count({ where: { status: 'FAILED', createdAt: { gte: since } } }),
      ]);

    const processed = completed + failed;
    const successRate = processed > 0 ? (completed / processed) * 100 : 100;
    const failureRate = processed > 0 ? (failed / processed) * 100 : 0;

    return {
      filesProcessed: total,
      successRate: Math.round(successRate * 10) / 10,
      failureRate: Math.round(failureRate * 10) / 10,
      avgProcessingTime: avgDuration._avg.processingDuration
        ? Math.round(avgDuration._avg.processingDuration / 1000 * 10) / 10
        : 0,
      incidentsCreated,
      incidentsResolved,
      dlqMessages: dlqCount,
    };
  }

  async getCharts(period = '7d') {
    const since = this.periodStart(period);
    const files = await this.prisma.file.findMany({
      where: { uploadedAt: { gte: since } },
      select: { uploadedAt: true, status: true },
    });

    const buckets = period === 'today' ? 6 : period === '7d' ? 7 : 4;
    const bucketMs = (Date.now() - since.getTime()) / buckets;

    const labels =
      period === 'today'
        ? ['6 AM', '8 AM', '10 AM', '12 PM', '2 PM', '4 PM']
        : period === '7d'
          ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
          : ['Week 1', 'Week 2', 'Week 3', 'Week 4'];

    const volume = new Array(buckets).fill(0);
    const failures = new Array(buckets).fill(0);

    for (const f of files) {
      const idx = Math.min(buckets - 1, Math.floor((f.uploadedAt.getTime() - since.getTime()) / bucketMs));
      volume[idx]++;
      if (f.status === 'FAILED') failures[idx]++;
    }

    return {
      processingVolume: labels.slice(0, buckets).map((label, i) => ({ label, value: volume[i] })),
      failureRate: labels.slice(0, buckets).map((label, i) => ({
        label,
        value: volume[i] > 0 ? Math.round((failures[i] / volume[i]) * 1000) / 10 : 0,
      })),
      incidentTrend: labels.slice(0, buckets).map((label) => ({ label, value: 0 })),
    };
  }

  async getDashboardStats() {
    const [totalFiles, processing, completed, failed, openIncidents, dlqMessages] =
      await Promise.all([
        this.prisma.file.count(),
        this.prisma.file.count({ where: { status: { in: ['PROCESSING', 'VALIDATING'] } } }),
        this.prisma.file.count({ where: { status: 'COMPLETED' } }),
        this.prisma.file.count({ where: { status: 'FAILED' } }),
        this.prisma.incident.count({ where: { status: { in: ['OPEN', 'INVESTIGATING'] } } }),
        this.prisma.dLQMessage.count({ where: { status: 'FAILED' } }),
      ]);

    return { totalFiles, processing, completed, failed, openIncidents, dlqMessages };
  }
}
