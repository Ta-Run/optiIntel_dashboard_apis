import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '@app/database';
import { toAuditStatus } from '../common/mappers';

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  private mapLog(log: Prisma.AuditLogGetPayload<{ include: { user: true } }>) {
    return {
      id: log.id,
      timestamp: log.createdAt.toISOString(),
      user: log.user?.email ?? 'system',
      action: log.action.toUpperCase().replace(/\./g, '_'),
      resource: log.resourceType.charAt(0).toUpperCase() + log.resourceType.slice(1),
      resourceId: log.resourceId ?? '',
      ipAddress: log.ipAddress ?? '',
      status: toAuditStatus(log.status),
    };
  }

  async findAll(filters: Record<string, string | undefined>) {
    const where: Prisma.AuditLogWhereInput = {};

    if (filters.user) where.user = { email: { contains: filters.user, mode: 'insensitive' } };
    if (filters.action) where.action = { contains: filters.action.replace(/_/g, '.'), mode: 'insensitive' };
    if (filters.status) where.status = filters.status.toUpperCase() as Prisma.EnumAuditLogStatusFilter['equals'];
    if (filters.date) {
      const start = new Date(filters.date);
      const end = new Date(filters.date);
      end.setDate(end.getDate() + 1);
      where.createdAt = { gte: start, lt: end };
    }

    const logs = await this.prisma.auditLog.findMany({
      where,
      include: { user: true },
      orderBy: { createdAt: 'desc' },
      take: 500,
    });

    return logs.map((l) => this.mapLog(l));
  }

  async getActions() {
    const rows = await this.prisma.auditLog.findMany({
      select: { action: true },
      distinct: ['action'],
    });
    return rows.map((r) => r.action.toUpperCase().replace(/\./g, '_'));
  }

  async getUsers() {
    const rows = await this.prisma.auditLog.findMany({
      where: { userId: { not: null } },
      select: { user: { select: { email: true } } },
      distinct: ['userId'],
    });
    return rows.map((r) => r.user?.email).filter(Boolean);
  }
}
