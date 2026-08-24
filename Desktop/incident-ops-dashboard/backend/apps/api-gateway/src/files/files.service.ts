import { Injectable, HttpStatus } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { createHash, randomUUID } from 'crypto';
import { PrismaService } from '@app/database';
import { AppException, ErrorCodes } from '@app/common';
import {
  toFileStatus,
  toFileType,
  fromFileStatus,
} from '../common/mappers';

const DEFAULT_TIMELINE = [
  { step: 'Uploaded', timestamp: null, status: 'pending', service: 'Upload Service' },
  { step: 'File Validation', timestamp: null, status: 'pending', service: 'Validation Service' },
  { step: 'Message Published', timestamp: null, status: 'pending', service: 'Queue Service' },
  { step: 'Processing Started', timestamp: null, status: 'pending', service: 'Processing Service' },
  { step: 'Database Processing', timestamp: null, status: 'pending', service: 'Database Service' },
  { step: 'Completed', timestamp: null, status: 'pending', service: 'Processing Service' },
];

@Injectable()
export class FilesService {
  constructor(private readonly prisma: PrismaService) {}

  private mapFile(
    file: Prisma.FileGetPayload<{ include: { uploadedBy: true; fileEvents: true } }>,
  ) {
    const timeline =
      file.fileEvents.length > 0
        ? file.fileEvents
            .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime())
            .map((e) => ({
              step: e.step,
              timestamp: e.timestamp.toISOString(),
              status: e.status,
              service: e.service,
            }))
        : DEFAULT_TIMELINE;

    return {
      id: file.id,
      name: file.originalName,
      type: toFileType(file.extension),
      size: file.size,
      uploadedBy: file.uploadedBy?.name ?? 'Unknown',
      uploadedAt: file.uploadedAt.toISOString(),
      processingStarted: file.processingStartedAt?.toISOString() ?? null,
      processingCompleted: file.processingCompletedAt?.toISOString() ?? null,
      processingDuration: file.processingDuration
        ? Math.round(file.processingDuration / 1000)
        : null,
      status: toFileStatus(file.status),
      failureReason: file.failureReason,
      timeline,
    };
  }

  async findAll(filters: Record<string, string | undefined>) {
    const where: Prisma.FileWhereInput = {};

    if (filters.status) {
      where.status = fromFileStatus(filters.status) as Prisma.EnumFileStatusFilter['equals'];
    }
    if (filters.type) {
      where.extension = filters.type.toLowerCase();
    }
    if (filters.uploadedBy) {
      where.uploadedBy = { name: filters.uploadedBy };
    }
    if (filters.date) {
      const start = new Date(filters.date);
      const end = new Date(filters.date);
      end.setDate(end.getDate() + 1);
      where.uploadedAt = { gte: start, lt: end };
    }
    if (filters.search) {
      where.OR = [
        { id: { contains: filters.search, mode: 'insensitive' } },
        { originalName: { contains: filters.search, mode: 'insensitive' } },
        { fileName: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    const files = await this.prisma.file.findMany({
      where,
      include: { uploadedBy: true, fileEvents: true },
      orderBy: { uploadedAt: 'desc' },
      take: filters.limit ? parseInt(filters.limit, 10) : undefined,
    });

    return files.map((f) => this.mapFile(f));
  }

  async findRecent(limit: number) {
    return this.findAll({ limit: String(limit) });
  }

  async findOne(id: string) {
    const file = await this.prisma.file.findUnique({
      where: { id },
      include: { uploadedBy: true, fileEvents: true },
    });
    if (!file) {
      throw new AppException(ErrorCodes.FILE_NOT_FOUND, 'File was not found', HttpStatus.NOT_FOUND);
    }
    return this.mapFile(file);
  }

  async getUploaders() {
    const users = await this.prisma.user.findMany({
      where: { uploadedFiles: { some: {} } },
      select: { name: true },
      distinct: ['name'],
    });
    return users.map((u) => u.name);
  }

  async upload(file: Express.Multer.File) {
    const ext = file.originalname.split('.').pop()?.toLowerCase() ?? 'txt';
    const checksum = createHash('sha256').update(file.buffer).digest('hex');

    const duplicate = await this.prisma.file.findUnique({ where: { checksum } });
    if (duplicate) {
      throw new AppException(ErrorCodes.DUPLICATE_FILE, 'File already exists', HttpStatus.CONFLICT);
    }

    const admin = await this.prisma.user.findFirst({ where: { role: 'ADMIN' } });
    const now = new Date();
    const storageKey = `files/${now.getFullYear()}/${now.getMonth() + 1}/${randomUUID()}/${file.originalname}`;

    const created = await this.prisma.file.create({
      data: {
        fileName: file.originalname,
        originalName: file.originalname,
        mimeType: file.mimetype,
        extension: ext,
        size: file.size,
        checksum,
        storageKey,
        status: 'UPLOADED',
        uploadedById: admin?.id,
        fileEvents: {
          create: {
            step: 'Uploaded',
            status: 'completed',
            service: 'Upload Service',
            timestamp: now,
          },
        },
      },
      include: { uploadedBy: true, fileEvents: true },
    });

    return this.mapFile(created);
  }

  async retry(id: string) {
    const file = await this.prisma.file.update({
      where: { id },
      data: {
        status: 'PROCESSING',
        processingStartedAt: new Date(),
        processingCompletedAt: null,
        failureReason: null,
      },
      include: { uploadedBy: true, fileEvents: true },
    });
    return this.mapFile(file);
  }

  async reprocess(id: string) {
    const file = await this.prisma.file.update({
      where: { id },
      data: {
        status: 'VALIDATING',
        processingStartedAt: null,
        processingCompletedAt: null,
        processingDuration: null,
        failureReason: null,
      },
      include: { uploadedBy: true, fileEvents: true },
    });
    return this.mapFile(file);
  }

  async getProcessingChart(period: string) {
    const hoursMap: Record<string, number> = { '24h': 24, '7d': 168, '30d': 720 };
    const hours = hoursMap[period] ?? 24;
    const since = new Date(Date.now() - hours * 60 * 60 * 1000);

    const files = await this.prisma.file.findMany({
      where: { uploadedAt: { gte: since } },
      select: { uploadedAt: true, status: true },
    });

    const buckets = period === '24h' ? 6 : period === '7d' ? 7 : 4;
    const bucketMs = (hours * 60 * 60 * 1000) / buckets;

    const labels =
      period === '24h'
        ? ['4h ago', '3h ago', '2h ago', '1h ago', '30m ago', 'Now']
        : period === '7d'
          ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
          : ['Week 1', 'Week 2', 'Week 3', 'Week 4'];

    const completed = new Array(buckets).fill(0);
    const failed = new Array(buckets).fill(0);

    for (const f of files) {
      const idx = Math.min(
        buckets - 1,
        Math.floor((f.uploadedAt.getTime() - since.getTime()) / bucketMs),
      );
      if (f.status === 'COMPLETED') completed[idx]++;
      if (f.status === 'FAILED') failed[idx]++;
    }

    return labels.slice(0, buckets).map((label, i) => ({
      label,
      completed: completed[i],
      failed: failed[i],
    }));
  }

  async search(query: string) {
    return this.findAll({ search: query });
  }
}
