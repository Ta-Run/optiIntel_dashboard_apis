/** Maps DB enums to frontend Title Case labels expected by the React UI. */

const titleCase = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();

export const toFileStatus = (status: string) => {
  const map: Record<string, string> = {
    UPLOADED: 'Uploaded',
    VALIDATING: 'Validating',
    VALIDATED: 'Validating',
    PROCESSING: 'Processing',
    COMPLETED: 'Completed',
    FAILED: 'Failed',
    QUARANTINED: 'Quarantined',
  };
  return map[status] ?? titleCase(status);
};

export const fromFileStatus = (status: string) => {
  const map: Record<string, string> = {
    Uploaded: 'UPLOADED',
    Validating: 'VALIDATING',
    Processing: 'PROCESSING',
    Completed: 'COMPLETED',
    Failed: 'FAILED',
    Quarantined: 'QUARANTINED',
  };
  return map[status] ?? status.toUpperCase();
};

export const toIncidentSeverity = (s: string) => titleCase(s);
export const fromIncidentSeverity = (s: string) => s.toUpperCase();

export const toIncidentStatus = (s: string) => {
  const map: Record<string, string> = {
    OPEN: 'Open',
    INVESTIGATING: 'Investigating',
    RESOLVED: 'Resolved',
    IGNORED: 'Ignored',
  };
  return map[s] ?? titleCase(s);
};

export const fromIncidentStatus = (s: string) => {
  const map: Record<string, string> = {
    Open: 'OPEN',
    Investigating: 'INVESTIGATING',
    Resolved: 'RESOLVED',
    Ignored: 'IGNORED',
  };
  return map[s] ?? s.toUpperCase();
};

export const toJobStatus = (s: string) => {
  const map: Record<string, string> = {
    PENDING: 'Pending',
    PROCESSING: 'Running',
    COMPLETED: 'Completed',
    FAILED: 'Failed',
    RETRYING: 'Running',
    DEAD_LETTERED: 'Failed',
  };
  return map[s] ?? titleCase(s);
};

export const toDlqStatus = (s: string) => {
  const map: Record<string, string> = {
    FAILED: 'Failed',
    RETRYING: 'Retrying',
    RESOLVED: 'Resolved',
    DELETED: 'Deleted',
  };
  return map[s] ?? titleCase(s);
};

export const toServiceStatus = (s: string) => {
  const map: Record<string, string> = {
    HEALTHY: 'Healthy',
    DEGRADED: 'Degraded',
    DOWN: 'Down',
  };
  return map[s] ?? titleCase(s);
};

export const toAuditStatus = (s: string) => titleCase(s);

export const toFileType = (ext: string) => ext.toUpperCase();

export const formatServiceName = (name: string) =>
  name
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
