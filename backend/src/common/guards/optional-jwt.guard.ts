import { ExecutionContext, Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * Swallows JWT errors so unauthenticated requests pass through with req.user = null.
 * When a valid token IS present, req.user is populated normally.
 */
@Injectable()
export class OptionalJwtGuard extends AuthGuard('jwt') {
  override canActivate(context: ExecutionContext) {
    return super.canActivate(context);
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  override handleRequest<TUser = any>(_err: unknown, user: TUser): TUser {
    return (user ?? null) as TUser;
  }
}
