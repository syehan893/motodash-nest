import {
  JobStatus,
  canTransitionJobStatus,
} from './job-status.enum';

describe('canTransitionJobStatus', () => {
  it('allows forward-only happy path', () => {
    expect(
      canTransitionJobStatus(JobStatus.WAITING, JobStatus.WASHING),
    ).toBe(true);
    expect(
      canTransitionJobStatus(JobStatus.WASHING, JobStatus.DRYING),
    ).toBe(true);
    expect(canTransitionJobStatus(JobStatus.DRYING, JobStatus.READY)).toBe(
      true,
    );
    expect(
      canTransitionJobStatus(JobStatus.READY, JobStatus.COMPLETED),
    ).toBe(true);
  });

  it('rejects skips and backward moves', () => {
    expect(
      canTransitionJobStatus(JobStatus.WAITING, JobStatus.DRYING),
    ).toBe(false);
    expect(
      canTransitionJobStatus(JobStatus.WASHING, JobStatus.WAITING),
    ).toBe(false);
    expect(
      canTransitionJobStatus(JobStatus.READY, JobStatus.WASHING),
    ).toBe(false);
  });

  it('allows cancel from non-terminal statuses only', () => {
    expect(
      canTransitionJobStatus(JobStatus.WAITING, JobStatus.CANCELLED),
    ).toBe(true);
    expect(
      canTransitionJobStatus(JobStatus.READY, JobStatus.CANCELLED),
    ).toBe(true);
    expect(
      canTransitionJobStatus(JobStatus.COMPLETED, JobStatus.CANCELLED),
    ).toBe(false);
  });

  it('rejects transitions from terminal statuses', () => {
    expect(
      canTransitionJobStatus(JobStatus.COMPLETED, JobStatus.READY),
    ).toBe(false);
    expect(
      canTransitionJobStatus(JobStatus.CANCELLED, JobStatus.WAITING),
    ).toBe(false);
  });
});
