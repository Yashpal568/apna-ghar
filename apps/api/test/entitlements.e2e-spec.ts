import { ForbiddenException, UnauthorizedException, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import { EntitlementsController } from '../src/entitlements/entitlements.controller';
import { EntitlementsService } from '../src/entitlements/entitlements.service';
import { ClerkAuthGuard } from '../src/auth/clerk-auth.guard';

describe('Entitlements Endpoint (e2e)', () => {
  let app: INestApplication;
  let authenticated = true;
  let currentUserId = 'user_owner_a';

  const mockEntitlementsService = {
    getUserEntitlements: jest.fn().mockImplementation(async (userId: string) => ({
      plan: { id: 'free-community', name: 'Community Free Tier', status: 'active' },
      features: {
        zeroBrokerage: true,
        instantMessaging: true,
        visitScheduling: true,
        verifiedBadge: true,
      },
      limits: { maxActiveListings: 10 },
      usage: {
        activeListings: userId === 'user_owner_a' ? 2 : 0,
        hiddenListings: 1,
        countedListings: userId === 'user_owner_a' ? 3 : 1,
        remainingListings: userId === 'user_owner_a' ? 7 : 9,
      },
    })),
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [EntitlementsController],
      providers: [{ provide: EntitlementsService, useValue: mockEntitlementsService }],
    })
      .overrideGuard(ClerkAuthGuard)
      .useValue({
        canActivate: (context: { switchToHttp: () => { getRequest: () => { auth?: { userId: string } } } }) => {
          if (!authenticated) {
            throw new UnauthorizedException('Bearer token required');
          }
          context.switchToHttp().getRequest().auth = { userId: currentUserId };
          return true;
        },
      })
      .compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.listen(0);
  });

  afterAll(async () => {
    await app?.close();
  });

  beforeEach(() => {
    authenticated = true;
    currentUserId = 'user_owner_a';
    jest.clearAllMocks();
  });

  it('rejects unauthenticated requests with 401', async () => {
    authenticated = false;
    const res = await fetch(`${await app.getUrl()}/api/v1/entitlements/me`);
    expect(res.status).toBe(401);
    expect(mockEntitlementsService.getUserEntitlements).not.toHaveBeenCalled();
  });

  it('returns only the authenticated user entitlements and ignores spoofed query params', async () => {
    const res = await fetch(
      `${await app.getUrl()}/api/v1/entitlements/me?userId=user_victim_b&planId=builder-portfolio`,
      { headers: { Authorization: 'Bearer valid_token' } },
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(mockEntitlementsService.getUserEntitlements).toHaveBeenCalledWith('user_owner_a');
    expect(body.plan.id).toBe('free-community');
    expect(body.limits.maxActiveListings).toBe(10);
    expect(body.usage.countedListings).toBe(3);
    expect(body.usage.remainingListings).toBe(7);
  });

  it('blocks unauthorized direct userId attempts (only /me exists)', async () => {
    const res = await fetch(`${await app.getUrl()}/api/v1/entitlements/user_victim_b`, {
      headers: { Authorization: 'Bearer valid_token' },
    });
    expect(res.status).toBe(404);
    expect(mockEntitlementsService.getUserEntitlements).not.toHaveBeenCalled();
  });

  it('never leaks secrets or internal fields', async () => {
    const res = await fetch(`${await app.getUrl()}/api/v1/entitlements/me`, {
      headers: { Authorization: 'Bearer valid_token' },
    });
    const text = await res.text();
    expect(text).not.toMatch(/mongodb|CLOUDINARY|CLERK_SECRET|password|token/i);
  });
});
