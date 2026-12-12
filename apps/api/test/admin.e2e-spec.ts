import { ForbiddenException, UnauthorizedException, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AdminController } from '../src/admin/admin.controller';
import { AdminService } from '../src/admin/admin.service';
import { AdminAuditService } from '../src/admin/admin-audit.service';
import { AdminAuthGuard } from '../src/properties/admin-auth.guard';

describe('Admin Module Endpoints (e2e)', () => {
  let app: INestApplication;
  let authRole: 'ADMIN' | 'USER' | 'UNAUTHENTICATED' = 'ADMIN';

  const mockAdminService = {
    getOverviewMetrics: jest.fn().mockResolvedValue({
      totalUsers: 142,
      totalProperties: 58,
      activeProperties: 45,
      totalReports: 12,
      openReports: 3,
      totalConversations: 89,
      totalOffers: 34,
      pendingOffers: 6,
      auditLogsRecent: 15,
    }),
    listUsers: jest.fn().mockResolvedValue({
      items: [{ clerkUserId: 'user_1', name: 'Test User', role: 'USER', accountStatus: 'active' }],
      pagination: { total: 1, page: 1, limit: 20, pages: 1 },
    }),
    getUserDetails: jest.fn().mockImplementation(async (userId: string) => {
      if (userId === 'user_1') {
        return { clerkUserId: 'user_1', name: 'Test User', role: 'USER', accountStatus: 'active' };
      }
      return null;
    }),
    setUserStatus: jest.fn().mockResolvedValue({
      success: true,
      user: { clerkUserId: 'user_1', accountStatus: 'suspended' },
    }),
    listProperties: jest.fn().mockResolvedValue({
      items: [{ _id: 'prop_1', title: 'Luxury Apt', status: 'active', priceAmount: 5000000 }],
      pagination: { total: 1, page: 1, limit: 20, pages: 1 },
    }),
    getPropertyDetails: jest.fn().mockImplementation(async (propertyId: string) => {
      if (propertyId === 'prop_1') {
        return { _id: 'prop_1', title: 'Luxury Apt', status: 'active', priceAmount: 5000000 };
      }
      return null;
    }),
    moderateProperty: jest.fn().mockResolvedValue({
      success: true,
      property: { _id: 'prop_1', status: 'hidden_by_owner' },
    }),
    listCategories: jest.fn().mockResolvedValue([
      { key: 'flat', label: 'Apartment / Flat', icon: '⌂', active: true, sortOrder: 1 },
    ]),
    toggleCategory: jest.fn().mockResolvedValue({
      key: 'flat',
      active: false,
    }),
    updateCategory: jest.fn().mockResolvedValue({
      key: 'flat',
      label: 'Updated Apartment',
      icon: '🏢',
      sortOrder: 2,
    }),
    getSettings: jest.fn().mockResolvedValue({
      success: true,
      settings: { immediatePublishing: true, maxPhotosPerListing: 15 },
      systemStatus: { database: 'connected', apiBackend: 'healthy', clerkAuth: 'configured', mediaStorage: 'configured' },
    }),
    updateSettings: jest.fn().mockResolvedValue({
      success: true,
      settings: { immediatePublishing: false, maxPhotosPerListing: 12 },
    }),
    listPlans: jest.fn().mockResolvedValue({
      success: true,
      plans: [{ id: 'free-community', name: 'Community Free Tier', status: 'active' }],
      monetizationPolicy: { commissionFee: 0, zeroBrokerageGuarantee: true, instantAccessForAll: true },
    }),
    updatePlan: jest.fn().mockResolvedValue({
      success: true,
      plans: [{ id: 'free-community', name: 'Community Free Tier', status: 'launch_included' }],
    }),
  };

  const mockAuditService = {
    listLogs: jest.fn().mockResolvedValue({
      items: [
        {
          _id: 'log_1',
          adminUserId: 'admin_test_1',
          action: 'user_suspend',
          targetType: 'user',
          targetId: 'user_1',
          createdAt: new Date().toISOString(),
        },
      ],
      pagination: { total: 1, page: 1, limit: 20, pages: 1 },
    }),
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [AdminController],
      providers: [
        { provide: AdminService, useValue: mockAdminService },
        { provide: AdminAuditService, useValue: mockAuditService },
        { provide: ConfigService, useValue: { get: () => 'test' } },
      ],
    })
      .overrideGuard(AdminAuthGuard)
      .useValue({
        canActivate: (context: { switchToHttp: () => { getRequest: () => { authUserId?: string; auth?: { userId: string } } } }) => {
          if (authRole === 'UNAUTHENTICATED') {
            throw new UnauthorizedException('Bearer token required');
          }
          if (authRole === 'USER') {
            throw new ForbiddenException('This account is not authorized for admin operations.');
          }
          const req = context.switchToHttp().getRequest();
          req.authUserId = 'admin_test_1';
          req.auth = { userId: 'admin_test_1' };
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
    authRole = 'ADMIN';
    jest.clearAllMocks();
  });

  it('1. GET /api/v1/admin/overview - returns platform metrics for authorized admin', async () => {
    const res = await fetch(`${await app.getUrl()}/api/v1/admin/overview`, {
      headers: { Authorization: 'Bearer valid_admin_token' },
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toEqual(expect.objectContaining({
      totalUsers: 142,
      totalProperties: 58,
      activeProperties: 45,
    }));
    expect(mockAdminService.getOverviewMetrics).toHaveBeenCalled();
  });

  it('2. GET /api/v1/admin/users - lists users with pagination', async () => {
    const res = await fetch(`${await app.getUrl()}/api/v1/admin/users?page=1&limit=10`, {
      headers: { Authorization: 'Bearer valid_admin_token' },
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.items).toHaveLength(1);
    expect(mockAdminService.listUsers).toHaveBeenCalledWith(expect.objectContaining({ page: 1, limit: 10 }));
  });

  it('3. GET /api/v1/admin/users/:userId - returns user details', async () => {
    const res = await fetch(`${await app.getUrl()}/api/v1/admin/users/user_1`, {
      headers: { Authorization: 'Bearer valid_admin_token' },
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.clerkUserId).toBe('user_1');
    expect(mockAdminService.getUserDetails).toHaveBeenCalledWith('user_1');
  });

  it('4. POST /api/v1/admin/users/:userId/status - updates status and logs action', async () => {
    const res = await fetch(`${await app.getUrl()}/api/v1/admin/users/user_1/status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer valid_admin_token' },
      body: JSON.stringify({ status: 'suspended', reason: 'Terms violation' }),
    });
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(mockAdminService.setUserStatus).toHaveBeenCalledWith(
      'admin_test_1',
      'user_1',
      expect.objectContaining({ status: 'suspended', reason: 'Terms violation' }),
    );
  });

  it('5. GET /api/v1/admin/properties - lists properties across statuses', async () => {
    const res = await fetch(`${await app.getUrl()}/api/v1/admin/properties?status=active`, {
      headers: { Authorization: 'Bearer valid_admin_token' },
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.items).toHaveLength(1);
    expect(mockAdminService.listProperties).toHaveBeenCalledWith(expect.objectContaining({ status: 'active' }));
  });

  it('6. GET /api/v1/admin/properties/:propertyId - returns single property detail', async () => {
    const res = await fetch(`${await app.getUrl()}/api/v1/admin/properties/prop_1`, {
      headers: { Authorization: 'Bearer valid_admin_token' },
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body._id).toBe('prop_1');
    expect(mockAdminService.getPropertyDetails).toHaveBeenCalledWith('prop_1');
  });

  it('7. POST /api/v1/admin/properties/:propertyId/status - moderates property status', async () => {
    const res = await fetch(`${await app.getUrl()}/api/v1/admin/properties/prop_1/status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer valid_admin_token' },
      body: JSON.stringify({ status: 'hidden_by_owner', reason: 'Verification pending' }),
    });
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(mockAdminService.moderateProperty).toHaveBeenCalledWith(
      'admin_test_1',
      'prop_1',
      expect.objectContaining({ status: 'hidden_by_owner', reason: 'Verification pending' }),
    );
  });

  it('8. GET /api/v1/admin/categories - lists all categories including inactive', async () => {
    const res = await fetch(`${await app.getUrl()}/api/v1/admin/categories`, {
      headers: { Authorization: 'Bearer valid_admin_token' },
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toHaveLength(1);
    expect(mockAdminService.listCategories).toHaveBeenCalled();
  });

  it('9. POST /api/v1/admin/categories/:key/toggle - toggles category active status', async () => {
    const res = await fetch(`${await app.getUrl()}/api/v1/admin/categories/flat/toggle`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer valid_admin_token' },
      body: JSON.stringify({ active: false }),
    });
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.active).toBe(false);
    expect(mockAdminService.toggleCategory).toHaveBeenCalledWith('admin_test_1', 'flat', false);
  });

  it('10. PATCH /api/v1/admin/categories/:key - updates category metadata', async () => {
    const res = await fetch(`${await app.getUrl()}/api/v1/admin/categories/flat`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer valid_admin_token' },
      body: JSON.stringify({ label: 'Updated Apartment', icon: '🏢', sortOrder: 2 }),
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.label).toBe('Updated Apartment');
    expect(mockAdminService.updateCategory).toHaveBeenCalledWith(
      'admin_test_1',
      'flat',
      expect.objectContaining({ label: 'Updated Apartment', icon: '🏢', sortOrder: 2 }),
    );
  });

  it('11. GET /api/v1/admin/audit-logs - lists audit log trail', async () => {
    const res = await fetch(`${await app.getUrl()}/api/v1/admin/audit-logs?action=user_suspend`, {
      headers: { Authorization: 'Bearer valid_admin_token' },
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.items).toHaveLength(1);
    expect(mockAuditService.listLogs).toHaveBeenCalledWith(expect.objectContaining({ action: 'user_suspend' }));
  });

  it('Security: Rejects unauthenticated request with 401', async () => {
    authRole = 'UNAUTHENTICATED';
    const res = await fetch(`${await app.getUrl()}/api/v1/admin/overview`);
    expect(res.status).toBe(401);
  });

  it('Security: Rejects non-admin user request with 403 Forbidden', async () => {
    authRole = 'USER';
    const res = await fetch(`${await app.getUrl()}/api/v1/admin/overview`, {
      headers: { Authorization: 'Bearer normal_user_token' },
    });
    expect(res.status).toBe(403);
  });

  it('12. GET /api/v1/admin/settings - returns persisted settings for authorized admin', async () => {
    const res = await fetch(`${await app.getUrl()}/api/v1/admin/settings`, {
      headers: { Authorization: 'Bearer valid_admin_token' },
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.settings.maxPhotosPerListing).toBe(15);
    expect(mockAdminService.getSettings).toHaveBeenCalled();
  });

  it('13. PATCH /api/v1/admin/settings - updates validated settings for authorized admin', async () => {
    const res = await fetch(`${await app.getUrl()}/api/v1/admin/settings`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer valid_admin_token' },
      body: JSON.stringify({ immediatePublishing: false, maxPhotosPerListing: 12 }),
    });
    expect(res.status).toBe(200);
    expect(mockAdminService.updateSettings).toHaveBeenCalledWith(
      'admin_test_1',
      expect.objectContaining({ immediatePublishing: false, maxPhotosPerListing: 12 }),
    );
  });

  it('14. GET /api/v1/admin/plans - returns persisted plans for authorized admin', async () => {
    const res = await fetch(`${await app.getUrl()}/api/v1/admin/plans`, {
      headers: { Authorization: 'Bearer valid_admin_token' },
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.plans).toHaveLength(1);
    expect(mockAdminService.listPlans).toHaveBeenCalled();
  });

  it('15. PATCH /api/v1/admin/plans - updates validated plan for authorized admin', async () => {
    const res = await fetch(`${await app.getUrl()}/api/v1/admin/plans`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer valid_admin_token' },
      body: JSON.stringify({ planId: 'free-community', updates: { status: 'launch_included' } }),
    });
    expect(res.status).toBe(200);
    expect(mockAdminService.updatePlan).toHaveBeenCalledWith(
      'admin_test_1',
      expect.objectContaining({ planId: 'free-community', updates: { status: 'launch_included' } }),
    );
  });

  it('Security: Rejects unauthenticated access to /admin/settings and /admin/plans with 401', async () => {
    authRole = 'UNAUTHENTICATED';
    const settingsGet = await fetch(`${await app.getUrl()}/api/v1/admin/settings`);
    const settingsPatch = await fetch(`${await app.getUrl()}/api/v1/admin/settings`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ maintenanceMode: true }),
    });
    const plansGet = await fetch(`${await app.getUrl()}/api/v1/admin/plans`);
    const plansPatch = await fetch(`${await app.getUrl()}/api/v1/admin/plans`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ planId: 'free-community', updates: { status: 'disabled' } }),
    });
    expect(settingsGet.status).toBe(401);
    expect(settingsPatch.status).toBe(401);
    expect(plansGet.status).toBe(401);
    expect(plansPatch.status).toBe(401);
  });

  it('Security: Rejects non-admin access to /admin/settings and /admin/plans with 403', async () => {
    authRole = 'USER';
    const headers = { Authorization: 'Bearer normal_user_token', 'Content-Type': 'application/json' };
    const settingsGet = await fetch(`${await app.getUrl()}/api/v1/admin/settings`, { headers });
    const settingsPatch = await fetch(`${await app.getUrl()}/api/v1/admin/settings`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ maintenanceMode: true }),
    });
    const plansGet = await fetch(`${await app.getUrl()}/api/v1/admin/plans`, { headers });
    const plansPatch = await fetch(`${await app.getUrl()}/api/v1/admin/plans`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ planId: 'free-community', updates: { status: 'disabled' } }),
    });
    expect(settingsGet.status).toBe(403);
    expect(settingsPatch.status).toBe(403);
    expect(plansGet.status).toBe(403);
    expect(plansPatch.status).toBe(403);
  });

  it('Security: Rejects unexpected fields and invalid bounds on settings/plans with 400', async () => {
    const headers = { Authorization: 'Bearer valid_admin_token', 'Content-Type': 'application/json' };
    const injectedSettings = await fetch(`${await app.getUrl()}/api/v1/admin/settings`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ maintenanceMode: true, role: 'SUPERADMIN', maxPhotosPerListing: 9999 }),
    });
    const injectedPlan = await fetch(`${await app.getUrl()}/api/v1/admin/plans`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ planId: 'free-community', updates: { priceAmount: 9999 } }),
    });
    expect(injectedSettings.status).toBe(400);
    expect(injectedPlan.status).toBe(400);
  });

  it('Security: Rejects client-supplied updatedAt of object, array, number, or string type with 400', async () => {
    const headers = { Authorization: 'Bearer valid_admin_token', 'Content-Type': 'application/json' };
    for (const badValue of [{ $gt: '' }, ['2026-01-01'], 1234567890, '2026-01-01T00:00:00.000Z']) {
      const res = await fetch(`${await app.getUrl()}/api/v1/admin/settings`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ maintenanceMode: true, updatedAt: badValue }),
      });
      expect(res.status).toBe(400);
    }
  });

  it('16. POST /admin/settings, POST /admin/plans, and PATCH /admin/plans/:planId work for authorized admin', async () => {
    const headers = { Authorization: 'Bearer valid_admin_token', 'Content-Type': 'application/json' };
    const postSettings = await fetch(`${await app.getUrl()}/api/v1/admin/settings`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ maintenanceMode: false }),
    });
    const postPlans = await fetch(`${await app.getUrl()}/api/v1/admin/plans`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ planId: 'free-community', updates: { status: 'active' } }),
    });
    const patchPlanById = await fetch(`${await app.getUrl()}/api/v1/admin/plans/free-community`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ status: 'active' }),
    });
    expect(postSettings.status).toBe(201);
    expect(postPlans.status).toBe(201);
    expect(patchPlanById.status).toBe(200);
  });
});
