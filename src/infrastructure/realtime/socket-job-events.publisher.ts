import { Injectable } from '@nestjs/common';
import {
  JobEventsPublisher,
  JobRealtimeEvent,
} from '../../application/jobs/job-events.port';
import { QueueRealtimeGateway } from './queue-realtime.gateway';

@Injectable()
export class SocketJobEventsPublisher implements JobEventsPublisher {
  constructor(private readonly gateway: QueueRealtimeGateway) {}

  publish(event: JobRealtimeEvent): void {
    this.gateway.emitToBranch(event.branchId, event.type, event);
  }
}
