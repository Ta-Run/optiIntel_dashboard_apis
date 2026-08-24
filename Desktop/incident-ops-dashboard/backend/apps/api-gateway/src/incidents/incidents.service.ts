import { Injectable, HttpStatus } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '@app/database';
import { AppException, ErrorCodes } from '@app/common';
import {
  toIncidentSeverity,
  toIncidentStatus,
  fromIncidentSeverity,
  fromIncidentStatus,
} from '../common/mappers';

@Injectable()
export class IncidentsService {
  constructor(private readonly prisma: PrismaService) {}

  private mapIncident(
    incident: Prisma.IncidentGetPayload<{ include: { assignedTo: true; events: true; file: true } }>,
  ) {
    return {
      id: incident.incidentNumber,
      uuid: incident.id,
      title: incident.title,
      severity: toIncidentSeverity(incident.severity),
      service: incident.service,
      status: toIncidentStatus(incident.status),
      environment: incident.environment,
      createdAt: incident.createdAt.toISOString(),
      updatedAt: incident.updatedAt.toISOString(),
      affectedFiles: incident.affectedFiles,
      assignedTo: incident.assignedTo?.name ?? 'Unassigned',
      description: incident.description ?? '',
      affectedFileIds: incident.fileId ? [incident.fileId] : [],
      timeline: incident.events
        .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
        .map((e) => ({
          timestamp: e.createdAt.toISOString(),
          event: e.message,
          type: e.type === 'resolved' ? 'success' : e.type === 'escalated' ? 'error' : 'info',
        })),
    };
  }

  async findAll(filters: Record<string, string | undefined>) {
    const where: Prisma.IncidentWhereInput = {};

    if (filters.severity) {
      where.severity = fromIncidentSeverity(filters.severity) as Prisma.EnumIncidentSeverityFilter['equals'];
    }
    if (filters.status) {
      where.status = fromIncidentStatus(filters.status) as Prisma.EnumIncidentStatusFilter['equals'];
    }
    if (filters.service) {
      where.service = { contains: filters.service, mode: 'insensitive' };
    }
    if (filters.date) {
      const start = new Date(filters.date);
      const end = new Date(filters.date);
      end.setDate(end.getDate() + 1);
      where.createdAt = { gte: start, lt: end };
    }
    if (filters.search) {
      where.OR = [
        { incidentNumber: { contains: filters.search, mode: 'insensitive' } },
        { title: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    const incidents = await this.prisma.incident.findMany({
      where,
      include: { assignedTo: true, events: true, file: true },
      orderBy: { createdAt: 'desc' },
    });

    return incidents.map((i) => this.mapIncident(i));
  }

  async findActive(limit: number) {
    const incidents = await this.prisma.incident.findMany({
      where: { status: { in: ['OPEN', 'INVESTIGATING'] } },
      include: { assignedTo: true, events: true, file: true },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return incidents.map((i) => this.mapIncident(i));
  }

  async findOne(id: string) {
    const incident = await this.prisma.incident.findFirst({
      where: { OR: [{ id }, { incidentNumber: id }] },
      include: { assignedTo: true, events: true, file: true },
    });
    if (!incident) {
      throw new AppException(ErrorCodes.INCIDENT_NOT_FOUND, 'Incident not found', HttpStatus.NOT_FOUND);
    }
    return this.mapIncident(incident);
  }

  async getServices() {
    const rows = await this.prisma.incident.findMany({
      select: { service: true },
      distinct: ['service'],
    });
    return rows.map((r) => r.service);
  }

  async resolve(id: string) {
    const incident = await this.prisma.incident.findFirst({
      where: { OR: [{ id }, { incidentNumber: id }] },
    });
    if (!incident) {
      throw new AppException(ErrorCodes.INCIDENT_NOT_FOUND, 'Incident not found', HttpStatus.NOT_FOUND);
    }

    const now = new Date();
    await this.prisma.incident.update({
      where: { id: incident.id },
      data: {
        status: 'RESOLVED',
        resolvedAt: now,
        events: {
          create: {
            type: 'resolved',
            message: 'Incident resolved by operator',
          },
        },
      },
    });

    return this.findOne(incident.incidentNumber);
  }

  async ignore(id: string) {
    const incident = await this.prisma.incident.findFirst({
      where: { OR: [{ id }, { incidentNumber: id }] },
    });
    if (!incident) {
      throw new AppException(ErrorCodes.INCIDENT_NOT_FOUND, 'Incident not found', HttpStatus.NOT_FOUND);
    }

    await this.prisma.incident.update({
      where: { id: incident.id },
      data: {
        status: 'IGNORED',
        events: {
          create: {
            type: 'status_changed',
            message: 'Incident marked as ignored',
          },
        },
      },
    });

    return this.findOne(incident.incidentNumber);
  }

  async assign(id: string, assignee: string) {
    const incident = await this.prisma.incident.findFirst({
      where: { OR: [{ id }, { incidentNumber: id }] },
    });
    if (!incident) {
      throw new AppException(ErrorCodes.INCIDENT_NOT_FOUND, 'Incident not found', HttpStatus.NOT_FOUND);
    }

    let user = await this.prisma.user.findFirst({ where: { name: assignee } });
    if (!user) {
      user = await this.prisma.user.findFirst({ where: { role: 'OPERATIONS' } });
    }

    await this.prisma.incident.update({
      where: { id: incident.id },
      data: {
        assignedToId: user?.id,
        status: incident.status === 'OPEN' ? 'INVESTIGATING' : incident.status,
        events: {
          create: {
            type: 'assigned',
            message: `Incident assigned to ${assignee}`,
          },
        },
      },
    });

    return this.findOne(incident.incidentNumber);
  }

  async search(query: string) {
    return this.findAll({ search: query });
  }
}
