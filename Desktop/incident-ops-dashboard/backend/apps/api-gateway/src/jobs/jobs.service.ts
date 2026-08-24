import { Injectable, HttpStatus } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '@app/database';
import { AppException, ErrorCodes } from '@app/common';
import { toJobStatus } from '../common/mappers';

@Injectable()
export class JobsService {
  constructor(private readonly prisma: PrismaService) {}

  private mapJob(job: Prisma.ProcessingJobGetPayload<{ include: { file: true } }>) {
    const duration =
      job.completedAt && job.startedAt
        ? Math.round((job.completedAt.getTime() - job.startedAt.getTime()) / 1000)
        : null;

    const progress =
      job.status === 'COMPLETED' ? 100 : job.status === 'PROCESSING' ? randomProgress(job.id) : 0;

    return {
      id: job.id,
      fileId: job.fileId,
      fileName: job.file?.originalName ?? 'Unknown',
      status: toJobStatus(job.status),
      progress,
      startedAt: job.startedAt?.toISOString() ?? null,
      completedAt: job.completedAt?.toISOString() ?? null,
      duration,
      service: 'Processing Service',
      retryCount: job.attempt,
      worker: job.worker,
      errorMessage: job.errorMessage,
    };
  }

  async findAll(filters: Record<string, string | undefined>) {
    const where: Prisma.ProcessingJobWhereInput = {};
    if (filters.status) {
      const statusMap: Record<string, string> = {
        Pending: 'PENDING',
        Running: 'PROCESSING',
        Completed: 'COMPLETED',
        Failed: 'FAILED',
        Cancelled: 'FAILED',
      };
      where.status = (statusMap[filters.status] ?? filters.status.toUpperCase()) as Prisma.EnumProcessingJobStatusFilter['equals'];
    }

    const jobs = await this.prisma.processingJob.findMany({
      where,
      include: { file: true },
      orderBy: { createdAt: 'desc' },
    });

    return jobs.map((j) => this.mapJob(j));
  }

  async findOne(id: string) {
    const job = await this.prisma.processingJob.findUnique({
      where: { id },
      include: { file: true },
    });
    if (!job) {
      throw new AppException(ErrorCodes.NOT_FOUND, 'Job not found', HttpStatus.NOT_FOUND);
    }
    return this.mapJob(job);
  }

  async retry(id: string) {
    const job = await this.prisma.processingJob.update({
      where: { id },
      data: {
        status: 'PROCESSING',
        attempt: { increment: 1 },
        startedAt: new Date(),
        completedAt: null,
        failedAt: null,
        errorMessage: null,
      },
      include: { file: true },
    });
    return this.mapJob(job);
  }

  async cancel(id: string) {
    const job = await this.prisma.processingJob.update({
      where: { id },
      data: { status: 'FAILED', errorMessage: 'Cancelled by operator', failedAt: new Date() },
      include: { file: true },
    });
    return { ...this.mapJob(job), status: 'Cancelled' };
  }
}

function randomProgress(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash + seed.charCodeAt(i) * (i + 1)) % 100;
  return Math.max(20, Math.min(90, hash));
}
