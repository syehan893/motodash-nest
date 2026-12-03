import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Inject, Logger } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import {
  TOKEN_SERVICE,
  TokenService,
} from '../../application/auth/token.service.port';
import {
  BRANCH_REPOSITORY,
  BranchRepository,
} from '../../domain/repositories/branch.repository';
import { UserRole } from '../../domain/enums/user-role.enum';

type AuthedSocket = Socket & {
  data: {
    user?: { id: string; role: UserRole };
  };
};

@WebSocketGateway({
  namespace: '/realtime',
  cors: { origin: true, credentials: true },
})
export class QueueRealtimeGateway implements OnGatewayConnection {
  private readonly logger = new Logger(QueueRealtimeGateway.name);

  @WebSocketServer()
  server!: Server;

  constructor(
    @Inject(TOKEN_SERVICE) private readonly tokens: TokenService,
    @Inject(BRANCH_REPOSITORY) private readonly branches: BranchRepository,
  ) {}

  async handleConnection(client: AuthedSocket): Promise<void> {
    try {
      const token = this.extractToken(client);
      if (!token) {
        client.disconnect(true);
        return;
      }
      const payload = await this.tokens.verifyAccessToken(token);
      client.data.user = { id: payload.sub, role: payload.role };
    } catch (error) {
      this.logger.warn(`WS auth failed: ${String(error)}`);
      client.disconnect(true);
    }
  }

  @SubscribeMessage('branch.subscribe')
  async subscribeBranch(
    @ConnectedSocket() client: AuthedSocket,
    @MessageBody() body: { branchId?: string },
  ): Promise<{ ok: boolean; room?: string; message?: string }> {
    const user = client.data.user;
    const branchId = body?.branchId;
    if (!user || !branchId) {
      return { ok: false, message: 'branchId is required' };
    }

    const allowed = await this.canAccessBranch(user, branchId);
    if (!allowed) {
      return { ok: false, message: 'Forbidden branch' };
    }

    const room = this.roomName(branchId);
    await client.join(room);
    return { ok: true, room };
  }

  @SubscribeMessage('branch.unsubscribe')
  async unsubscribeBranch(
    @ConnectedSocket() client: AuthedSocket,
    @MessageBody() body: { branchId?: string },
  ): Promise<{ ok: boolean }> {
    if (body?.branchId) {
      await client.leave(this.roomName(body.branchId));
    }
    return { ok: true };
  }

  emitToBranch(branchId: string, event: string, payload: unknown): void {
    if (!this.server) {
      return;
    }
    this.server.to(this.roomName(branchId)).emit(event, payload);
  }

  private roomName(branchId: string): string {
    return `branch:${branchId}`;
  }

  private extractToken(client: Socket): string | null {
    const auth = client.handshake.auth as { token?: string } | undefined;
    if (auth?.token) {
      return auth.token;
    }
    const header = client.handshake.headers.authorization;
    if (typeof header === 'string' && header.startsWith('Bearer ')) {
      return header.slice('Bearer '.length).trim();
    }
    const queryToken = client.handshake.query.token;
    if (typeof queryToken === 'string') {
      return queryToken;
    }
    return null;
  }

  private async canAccessBranch(
    user: { id: string; role: UserRole },
    branchId: string,
  ): Promise<boolean> {
    const branch = await this.branches.findById(branchId);
    if (!branch || !branch.isActive) {
      return false;
    }
    if (user.role === UserRole.OWNER) {
      return branch.ownerId === user.id;
    }
    return this.branches.isUserAssigned(user.id, branchId);
  }
}
