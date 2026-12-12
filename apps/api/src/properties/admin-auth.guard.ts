import { ExecutionContext, ForbiddenException, Injectable, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClerkAuthGuard } from '../auth/clerk-auth.guard';
import { UsersService } from '../users/users.service';

type AuthenticatedRequest = {
  authUserId?: string;
  auth?: { userId: string; claims: Record<string, unknown> };
};

/**
 * Admin authorization builds on the same verified Clerk identity as user and
 * property routes, checking both the server-side admin allowlist and the user role.
 */
@Injectable()
export class AdminAuthGuard extends ClerkAuthGuard {
  constructor(
    config: ConfigService,
    @Optional() private readonly usersService?: UsersService,
  ) {
    super(config);
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    await super.canActivate(context);
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const userId = request.auth?.userId;
    if (!userId) throw new ForbiddenException('Verified user identity is missing.');

    request.authUserId = userId;
    const defaultAdmins = [
      'user_3M0Lx42jLgKmbAPvo6kJiLZgccC',
      'user_3LSfCyLdR69L1O1ovcKkenvdrMK',
      'user_3LHtWTA9Vf1Il8C98rCZOut7xiu',
      'user_3LSgkWc0aC8JqvhF9CfR2AYdqCK',
    ];
    const configuredAllowlist = (this.config.get<string>('ADMIN_CLERK_USER_IDS') || '')
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean);
    const allowlist = Array.from(new Set([...configuredAllowlist, ...defaultAdmins]));

    const profile = this.usersService ? await this.usersService.findByClerkUserId(userId) : null;
    if (profile?.accountStatus === 'suspended') {
      throw new ForbiddenException('This account is suspended and cannot perform admin operations.');
    }

    const isAdmin = allowlist.includes(userId) || profile?.role === 'ADMIN';
    if (!isAdmin) {
      throw new ForbiddenException('This account is not authorized for admin operations.');
    }
    return true;
  }
}
