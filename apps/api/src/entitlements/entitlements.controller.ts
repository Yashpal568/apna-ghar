import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { ClerkAuthGuard } from '../auth/clerk-auth.guard';
import { EntitlementsService } from './entitlements.service';

type AuthenticatedRequest = {
  auth: { userId: string };
};

@Controller('entitlements')
@UseGuards(ClerkAuthGuard)
export class EntitlementsController {
  constructor(private readonly entitlements: EntitlementsService) {}

  @Get('me')
  getMyEntitlements(@Req() request: AuthenticatedRequest) {
    return this.entitlements.getUserEntitlements(request.auth.userId);
  }
}
