import { Injectable, HttpStatus } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '@app/database';
import { AppException, ErrorCodes } from '@app/common';
import { toDlqStatus } from '../common/mappers';

@Injectable()
export class DlqService {
  constructor(private readonly prisma: PrismaService) {}

  private mapMessage(msg: Prisma.DLQMessageGetPayload<{ include: { file: true } }>) {
    const payload = msg.payload as Record<string, unknown>;
    return {
      id: msg.id,
      fileId: msg.fileId ?? '',
      queue: msg.queueName,
      failureReason: msg.failureReason,
      retryCount: msg.retryCount,
      createdAt: msg.createdAt.toISOString(),
      status: toDlqStatus(msg.status),
      payload: {
        ...payload,
        fileId: msg.fileId,
        fileName: msg.file?.originalName,
      },
      error: msg.failureReason,
      stackTrace: (payload?.stackTrace as string) ?? `Error: ${msg.failureReason}`,
      firstFailure: msg.firstFailedAt.toISOString(),
      lastFailure: msg.lastFailedAt.toISOString(),
    };
  }

  async findAll(filters: Record<string, string | undefined>) {
    const where: Prisma.DLQMessageWhereInput = { status: { not: 'DELETED' } };

    if (filters.queue) where.queueName = { contains: filters.queue, mode: 'insensitive' };
    if (filters.status) {
      where.status = filters.status.toUpperCase() as Prisma.EnumDLQMessageStatusFilter['equals'];
    }
    if (filters.retryCount) {
      where.retryCount = { gte: parseInt(filters.retryCount, 10) };
    }
    if (filters.date) {
      const start = new Date(filters.date);
      const end = new Date(filters.date);
      end.setDate(end.getDate() + 1);
      where.createdAt = { gte: start, lt: end };
    }

    const messages = await this.prisma.dLQMessage.findMany({
      where,
      include: { file: true },
      orderBy: { createdAt: 'desc' },
    });

    return messages.map((m) => this.mapMessage(m));
  }

  async findOne(id: string) {
    const msg = await this.prisma.dLQMessage.findUnique({
      where: { id },
      include: { file: true },
    });
    if (!msg || msg.status === 'DELETED') {
      throw new AppException(ErrorCodes.DLQ_NOT_FOUND, 'DLQ message not found', HttpStatus.NOT_FOUND);
    }
    return this.mapMessage(msg);
  }

  async retry(id: string) {
    const msg = await this.prisma.dLQMessage.update({
      where: { id },
      data: { status: 'RETRYING', retryCount: { increment: 1 }, lastFailedAt: new Date() },
      include: { file: true },
    });
    return this.mapMessage(msg);
  }

  async remove(id: string) {
    await this.prisma.dLQMessage.update({
      where: { id },
      data: { status: 'DELETED' },
    });
    return { success: true };
  }

  async getQueues() {
    const rows = await this.prisma.dLQMessage.findMany({
      where: { status: { not: 'DELETED' } },
      select: { queueName: true },
      distinct: ['queueName'],
    });
    return rows.map((r) => r.queueName);
  }

  async search(query: string) {
    const messages = await this.prisma.dLQMessage.findMany({
      where: {
        status: { not: 'DELETED' },
        OR: [
          { id: { contains: query, mode: 'insensitive' } },
          { fileId: { contains: query, mode: 'insensitive' } },
          { failureReason: { contains: query, mode: 'insensitive' } },
        ],
      },
      include: { file: true },
      take: 10,
    });
    return messages.map((m) => this.mapMessage(m));
  }
}
