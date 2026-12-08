import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { UserRole } from '../../../domain/enums/user-role.enum';

export type RequestUser = {
  id: string;
  role: UserRole;
};

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): RequestUser => {
    const request = ctx.switchToHttp().getRequest<{ user: RequestUser }>();
    return request.user;
  },
);
