export enum JobStatus {
  WAITING = 'WAITING',
  WASHING = 'WASHING',
  DRYING = 'DRYING',
  READY = 'READY',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

export const ACTIVE_JOB_STATUSES: JobStatus[] = [
  JobStatus.WAITING,
  JobStatus.WASHING,
  JobStatus.DRYING,
  JobStatus.READY,
];

export const TERMINAL_JOB_STATUSES: JobStatus[] = [
  JobStatus.COMPLETED,
  JobStatus.CANCELLED,
];

const FORWARD_ORDER: JobStatus[] = [
  JobStatus.WAITING,
  JobStatus.WASHING,
  JobStatus.DRYING,
  JobStatus.READY,
  JobStatus.COMPLETED,
];

export function canTransitionJobStatus(
  from: JobStatus,
  to: JobStatus,
): boolean {
  if (from === to) {
    return false;
  }
  if (TERMINAL_JOB_STATUSES.includes(from)) {
    return false;
  }
  if (to === JobStatus.CANCELLED) {
    return true;
  }
  const fromIndex = FORWARD_ORDER.indexOf(from);
  const toIndex = FORWARD_ORDER.indexOf(to);
  if (fromIndex < 0 || toIndex < 0) {
    return false;
  }
  return toIndex === fromIndex + 1;
}
