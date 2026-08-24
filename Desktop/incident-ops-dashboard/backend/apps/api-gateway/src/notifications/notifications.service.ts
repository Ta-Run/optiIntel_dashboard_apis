import { Injectable } from '@nestjs/common';
import { PrismaService } from '@app/database';

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    const notifications = await this.prisma.notification.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    return notifications.map((n) => ({
      id: n.id,
      type: n.type,
      title: n.title,
      message: n.message,
      read: n.read,
      timestamp: n.createdAt.toISOString(),
      createdAt: n.createdAt.toISOString(),
    }));
  }

  async markRead(id: string) {
    await this.prisma.notification.update({
      where: { id },
      data: { read: true },
    });
    return { success: true };
  }

  async markAllRead() {
    await this.prisma.notification.updateMany({
      where: { read: false },
      data: { read: true },
    });
    return { success: true };
  }
}
