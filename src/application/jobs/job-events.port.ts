import { Job } from '../../domain/entities/job.entity';

export const JOB_EVENTS = Symbol('JOB_EVENTS');

export type JobRealtimeEvent =
  | { type: 'queue.updated'; branchId: string; queue: Job[] }
  | { type: 'job.updated'; branchId: string; job: Job }
  | {
      type: 'job.status_changed';
      branchId: string;
      job: Job;
      fromStatus: string;
      toStatus: string;
    };

export interface JobEventsPublisher {
  publish(event: JobRealtimeEvent): void;
}
