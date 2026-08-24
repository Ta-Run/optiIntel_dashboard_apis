import { PrismaClient, UserRole } from '@prisma/client';
import { createHash, randomUUID } from 'crypto';

const prisma = new PrismaClient();

const SEED_COUNT = parseInt(process.env.SEED_COUNT ?? '50', 10);
const FRESH = process.argv.includes('--fresh');
const DEV_PASSWORD = 'Password123!';

const envInt = (name: string, fallback: number) => {
  const value = process.env[name];
  return value ? parseInt(value, 10) : fallback;
};

const counts = {
  extraUsers: envInt('SEED_USERS', Math.max(10, Math.floor(SEED_COUNT / 5))),
  files: envInt('SEED_FILES', SEED_COUNT),
  incidents: envInt('SEED_INCIDENTS', Math.floor(SEED_COUNT * 0.4)),
  dlq: envInt('SEED_DLQ', Math.floor(SEED_COUNT * 0.3)),
  processedEvents: envInt('SEED_PROCESSED_EVENTS', SEED_COUNT),
  auditLogs: envInt('SEED_AUDIT_LOGS', SEED_COUNT * 2),
  notifications: envInt('SEED_NOTIFICATIONS', SEED_COUNT),
};

const FIXED_USERS: Array<{ email: string; name: string; role: UserRole }> = [
  { email: 'admin@example.com', name: 'Admin User', role: 'ADMIN' },
  { email: 'operations@example.com', name: 'Operations User', role: 'OPERATIONS' },
  { email: 'support@example.com', name: 'Support User', role: 'SUPPORT' },
  { email: 'viewer@example.com', name: 'Viewer User', role: 'VIEWER' },
];

const hashPassword = (password: string) =>
  createHash('sha256').update(password).digest('hex');

const pick = <T>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];

const randomInt = (min: number, max: number) =>
  Math.floor(Math.random() * (max - min + 1)) + min;

const randomDate = (daysAgo: number) => {
  const now = Date.now();
  const offset = randomInt(0, daysAgo * 24 * 60 * 60 * 1000);
  return new Date(now - offset);
};

const SERVICES = [
  'file-service',
  'validation-service',
  'processing-service',
  'incident-service',
  'notification-service',
  'audit-service',
  'api-gateway',
] as const;

const MIME_TYPES = [
  'text/csv',
  'application/json',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/pdf',
  'application/xml',
  'text/plain',
] as const;

const EXTENSIONS = ['csv', 'json', 'xlsx', 'pdf', 'xml', 'txt'] as const;

const FILE_STATUSES = [
  'UPLOADED',
  'VALIDATING',
  'VALIDATED',
  'PROCESSING',
  'COMPLETED',
  'FAILED',
  'QUARANTINED',
] as const;

const JOB_STATUSES = [
  'PENDING',
  'PROCESSING',
  'COMPLETED',
  'FAILED',
  'RETRYING',
  'DEAD_LETTERED',
] as const;

const INCIDENT_SEVERITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const;
const INCIDENT_STATUSES = ['OPEN', 'INVESTIGATING', 'RESOLVED', 'IGNORED'] as const;
const DLQ_STATUSES = ['FAILED', 'RETRYING', 'RESOLVED', 'DELETED'] as const;
const HEALTH_STATUSES = ['HEALTHY', 'DEGRADED', 'DOWN'] as const;
const AUDIT_STATUSES = ['SUCCESS', 'FAILURE'] as const;
const NOTIFICATION_TYPES = [
  'CRITICAL_INCIDENT',
  'PROCESSING_FAILED',
  'DLQ_MESSAGE',
  'SERVICE_RECOVERED',
  'INCIDENT_RESOLVED',
  'INFO',
] as const;

const USER_ROLES = ['ADMIN', 'OPERATIONS', 'SUPPORT', 'VIEWER'] as const;

const FILE_EVENT_STEPS = [
  'upload',
  'validate',
  'scan',
  'transform',
  'store',
  'notify',
] as const;

const INCIDENT_EVENT_TYPES = [
  'created',
  'assigned',
  'status_changed',
  'comment',
  'resolved',
  'escalated',
] as const;

const AUDIT_ACTIONS = [
  'file.upload',
  'file.retry',
  'incident.create',
  'incident.resolve',
  'dlq.retry',
  'user.login',
  'user.logout',
] as const;

const QUEUE_NAMES = [
  'file-uploaded',
  'file-validation',
  'file-processing',
  'incident',
  'notification',
] as const;

async function clearDatabase() {
  console.log('Clearing existing data...');
  await prisma.incidentEvent.deleteMany();
  await prisma.incident.deleteMany();
  await prisma.fileEvent.deleteMany();
  await prisma.processingJob.deleteMany();
  await prisma.dLQMessage.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.file.deleteMany();
  await prisma.processedEvent.deleteMany();
  await prisma.serviceHealth.deleteMany();
  await prisma.user.deleteMany();
}

async function seedFixedUsers() {
  for (const user of FIXED_USERS) {
    await prisma.user.upsert({
      where: { email: user.email },
      update: {
        passwordHash: hashPassword(DEV_PASSWORD),
        name: user.name,
        role: user.role,
        isActive: true,
      },
      create: {
        email: user.email,
        passwordHash: hashPassword(DEV_PASSWORD),
        name: user.name,
        role: user.role,
        isActive: true,
      },
    });
  }
}

async function seedUsers(count: number) {
  const users = Array.from({ length: count }, (_, i) => ({
    email: `user${i + 1}@example.com`,
    passwordHash: hashPassword(DEV_PASSWORD),
    name: `User ${i + 1}`,
    role: pick(USER_ROLES),
    isActive: Math.random() > 0.1,
    createdAt: randomDate(90),
  }));

  await prisma.user.createMany({ data: users, skipDuplicates: true });
}

async function seedServiceHealth() {
  const records = SERVICES.map((serviceName) => ({
    serviceName,
    status: pick(HEALTH_STATUSES),
    latency: randomInt(10, 500),
    errorRate: Math.random() * 5,
    requestCount: randomInt(100, 50000),
    lastHealthCheck: randomDate(1),
    metadata: { region: 'us-east-1', version: `1.${randomInt(0, 9)}.${randomInt(0, 20)}` },
  }));

  await prisma.serviceHealth.createMany({ data: records, skipDuplicates: true });
}

async function seedFiles(count: number, userIds: string[]) {
  const files = Array.from({ length: count }, (_, i) => {
    const ext = pick(EXTENSIONS);
    const status = pick(FILE_STATUSES);
    const uploadedAt = randomDate(60);
    const processingStarted =
      status !== 'UPLOADED' ? new Date(uploadedAt.getTime() + randomInt(1000, 60000)) : null;
    const processingCompleted =
      processingStarted && ['COMPLETED', 'FAILED'].includes(status)
        ? new Date(processingStarted.getTime() + randomInt(5000, 300000))
        : null;

    return {
      fileName: `file-${i + 1}.${ext}`,
      originalName: `report-${randomInt(1000, 9999)}.${ext}`,
      mimeType: pick(MIME_TYPES),
      extension: ext,
      size: randomInt(1024, 50 * 1024 * 1024),
      checksum: randomUUID(),
      storageKey: `uploads/${randomUUID()}/file-${i + 1}.${ext}`,
      status,
      uploadedById: pick(userIds),
      uploadedAt,
      processingStartedAt: processingStarted,
      processingCompletedAt: processingCompleted,
      processingDuration: processingCompleted
        ? processingCompleted.getTime() - (processingStarted?.getTime() ?? 0)
        : null,
      failureReason: status === 'FAILED' ? 'Validation timeout exceeded' : null,
      createdAt: uploadedAt,
    };
  });

  await prisma.file.createMany({ data: files });
  return prisma.file.findMany({ select: { id: true, status: true } });
}

async function seedFileEvents(fileIds: string[]) {
  const events = fileIds.flatMap((fileId) =>
    Array.from({ length: randomInt(2, 6) }, () => ({
      fileId,
      step: pick(FILE_EVENT_STEPS),
      status: pick(['success', 'failure', 'pending'] as const),
      service: pick(SERVICES),
      metadata: { durationMs: randomInt(10, 5000) },
      timestamp: randomDate(30),
    })),
  );

  await prisma.fileEvent.createMany({ data: events });
}

async function seedProcessingJobs(fileIds: string[]) {
  const jobs = fileIds.flatMap((fileId) =>
    Array.from({ length: randomInt(1, 3) }, () => {
      const status = pick(JOB_STATUSES);
      const startedAt = randomDate(30);
      return {
        fileId,
        status,
        attempt: randomInt(0, 5),
        maxAttempts: 5,
        startedAt,
        completedAt: status === 'COMPLETED' ? new Date(startedAt.getTime() + randomInt(1000, 60000)) : null,
        failedAt: status === 'FAILED' ? new Date(startedAt.getTime() + randomInt(1000, 30000)) : null,
        errorMessage: status === 'FAILED' ? pick(['Connection timeout', 'Invalid format', 'Worker crashed']) : null,
        worker: `worker-${randomInt(1, 5)}`,
        createdAt: startedAt,
      };
    }),
  );

  await prisma.processingJob.createMany({ data: jobs });
}

async function seedIncidents(count: number, fileIds: string[], userIds: string[]) {
  const incidents = Array.from({ length: count }, (_, i) => {
    const status = pick(INCIDENT_STATUSES);
    const createdAt = randomDate(45);
    return {
      incidentNumber: `INC-${String(i + 1).padStart(6, '0')}`,
      title: pick([
        'File processing backlog detected',
        'Validation service degraded',
        'High error rate on upload pipeline',
        'DLQ queue depth exceeded threshold',
        'Storage latency spike',
        'Duplicate file checksum collision',
      ]),
      description: 'Auto-generated incident for dashboard testing.',
      severity: pick(INCIDENT_SEVERITIES),
      status,
      service: pick(SERVICES),
      fileId: Math.random() > 0.3 ? pick(fileIds) : null,
      assignedToId: Math.random() > 0.2 ? pick(userIds) : null,
      environment: pick(['Production', 'Staging', 'Development']),
      affectedFiles: randomInt(0, 20),
      createdAt,
      resolvedAt: status === 'RESOLVED' ? new Date(createdAt.getTime() + randomInt(3600000, 86400000)) : null,
    };
  });

  await prisma.incident.createMany({ data: incidents });
  return prisma.incident.findMany({ select: { id: true } });
}

async function seedIncidentEvents(incidentIds: string[]) {
  const events = incidentIds.flatMap((incidentId) =>
    Array.from({ length: randomInt(2, 8) }, () => ({
      incidentId,
      type: pick(INCIDENT_EVENT_TYPES),
      message: pick([
        'Incident acknowledged by on-call engineer',
        'Root cause identified in validation step',
        'Retry initiated for affected files',
        'Status updated after mitigation',
        'Escalated to platform team',
      ]),
      metadata: { source: 'seed-script' },
      createdAt: randomDate(30),
    })),
  );

  await prisma.incidentEvent.createMany({ data: events });
}

async function seedDlqMessages(count: number, fileIds: string[]) {
  const messages = Array.from({ length: count }, (_, i) => ({
    messageId: randomUUID(),
    eventId: randomUUID(),
    queueName: pick(QUEUE_NAMES),
    fileId: Math.random() > 0.3 ? pick(fileIds) : null,
    failureReason: pick([
      'Max retry attempts exceeded',
      'Malformed payload',
      'Downstream service unavailable',
      'Checksum mismatch after processing',
    ]),
    payload: {
      eventType: 'file.processing.failed',
      attempt: randomInt(1, 5),
      index: i + 1,
    },
    retryCount: randomInt(0, 5),
    status: pick(DLQ_STATUSES),
    firstFailedAt: randomDate(20),
    lastFailedAt: randomDate(5),
    createdAt: randomDate(20),
  }));

  await prisma.dLQMessage.createMany({ data: messages });
}

async function seedProcessedEvents(count: number) {
  const events = Array.from({ length: count }, () => ({
    eventId: randomUUID(),
    eventType: pick(['file.uploaded', 'file.validated', 'file.processed', 'incident.created']),
    consumer: pick(SERVICES),
    processedAt: randomDate(14),
  }));

  await prisma.processedEvent.createMany({ data: events, skipDuplicates: true });
}

async function seedAuditLogs(count: number, userIds: string[]) {
  const logs = Array.from({ length: count }, () => ({
    userId: Math.random() > 0.1 ? pick(userIds) : null,
    action: pick(AUDIT_ACTIONS),
    resourceType: pick(['file', 'incident', 'dlq_message', 'user']),
    resourceId: randomUUID(),
    metadata: { userAgent: 'seed-script/1.0' },
    ipAddress: `10.0.${randomInt(0, 255)}.${randomInt(1, 254)}`,
    status: pick(AUDIT_STATUSES),
    createdAt: randomDate(30),
  }));

  await prisma.auditLog.createMany({ data: logs });
}

async function seedNotifications(count: number, userIds: string[]) {
  const notifications = Array.from({ length: count }, () => ({
    userId: Math.random() > 0.15 ? pick(userIds) : null,
    type: pick(NOTIFICATION_TYPES),
    title: pick([
      'Critical incident opened',
      'File processing failed',
      'New DLQ message',
      'Service recovered',
      'Incident resolved',
    ]),
    message: 'Auto-generated notification for dashboard testing.',
    read: Math.random() > 0.6,
    metadata: { channel: 'in-app' },
    createdAt: randomDate(14),
  }));

  await prisma.notification.createMany({ data: notifications });
}

async function main() {
  console.log(`Seeding database (SEED_COUNT=${SEED_COUNT}, fresh=${FRESH})...`);
  console.log('Counts:', counts);

  if (FRESH) {
    await clearDatabase();
  }

  await seedFixedUsers();
  await seedUsers(counts.extraUsers);
  const users = await prisma.user.findMany({ select: { id: true, email: true } });
  const userIds = users.map((u) => u.id);
  console.log(`  users: ${FIXED_USERS.length} fixed + ${counts.extraUsers} random (${userIds.length} total)`);

  await seedServiceHealth();
  console.log(`  service_health: ${SERVICES.length}`);

  const files = await seedFiles(counts.files, userIds);
  const fileIds = files.map((f) => f.id);
  console.log(`  files: ${fileIds.length}`);

  await seedFileEvents(fileIds);
  await seedProcessingJobs(fileIds);
  console.log(`  file_events & processing_jobs: created`);

  const incidents = await seedIncidents(counts.incidents, fileIds, userIds);
  await seedIncidentEvents(incidents.map((i) => i.id));
  console.log(`  incidents: ${incidents.length}`);

  await seedDlqMessages(counts.dlq, fileIds);
  console.log(`  dlq_messages: ${counts.dlq}`);

  await seedProcessedEvents(counts.processedEvents);
  console.log(`  processed_events: ${counts.processedEvents}`);

  await seedAuditLogs(counts.auditLogs, userIds);
  console.log(`  audit_logs: ${counts.auditLogs}`);

  await seedNotifications(counts.notifications, userIds);
  console.log(`  notifications: ${counts.notifications}`);

  console.log('\nSeed completed successfully.\n');
  console.log('Login users (password for all: Password123!):');
  for (const user of FIXED_USERS) {
    console.log(`  ${user.email.padEnd(26)} ${user.role}`);
  }
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
