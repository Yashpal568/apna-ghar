import { BadRequestException, NotFoundException } from '@nestjs/common';
import { AdminService } from './admin.service';

describe('AdminService', () => {
  let service: AdminService;
  let userModel: {
    find: jest.Mock;
    findOne: jest.Mock;
    countDocuments: jest.Mock;
  };
  let propertyModel: {
    find: jest.Mock;
    findById: jest.Mock;
    countDocuments: jest.Mock;
  };
  let reportModel: {
    find: jest.Mock;
    countDocuments: jest.Mock;
  };
  let categoryModel: {
    find: jest.Mock;
    findOne: jest.Mock;
  };
  let settingsModel: {
    findOne: jest.Mock;
    create: jest.Mock;
    findOneAndUpdate: jest.Mock;
  };
  let plansModel: {
    distinct: jest.Mock;
    updateOne: jest.Mock;
    find: jest.Mock;
    findOne: jest.Mock;
  };
  let auditService: {
    recordLog: jest.Mock;
    listLogs: jest.Mock;
  };
  let configService: {
    get: jest.Mock;
  };

  const adminId = 'clerk_admin_1';
  const targetUserId = 'clerk_user_2';
  const propertyId = '507f1f77bcf86cd799439011';

  beforeEach(() => {
    jest.clearAllMocks();
    userModel = {
      find: jest.fn(),
      findOne: jest.fn(),
      countDocuments: jest.fn().mockReturnValue({ exec: jest.fn().mockResolvedValue(10) }),
    };
    propertyModel = {
      find: jest.fn(),
      findById: jest.fn(),
      countDocuments: jest.fn().mockReturnValue({ exec: jest.fn().mockResolvedValue(5) }),
    };
    reportModel = {
      find: jest.fn(),
      countDocuments: jest.fn().mockReturnValue({ exec: jest.fn().mockResolvedValue(2) }),
    };
    categoryModel = {
      find: jest.fn(),
      findOne: jest.fn(),
    };
    settingsModel = {
      findOne: jest.fn(),
      create: jest.fn(),
      findOneAndUpdate: jest.fn(),
    };
    plansModel = {
      distinct: jest.fn(),
      updateOne: jest.fn().mockResolvedValue({ acknowledged: true }),
      find: jest.fn(),
      findOne: jest.fn(),
    };
    auditService = {
      recordLog: jest.fn().mockResolvedValue({ _id: 'log_1' }),
      listLogs: jest.fn().mockResolvedValue({ items: [], pagination: { total: 0 } }),
    };
    configService = {
      get: jest.fn((key: string) => {
        if (key === 'CLERK_SECRET_KEY') return 'sk_test_dummy';
        if (key === 'CLOUDINARY_CLOUD_NAME') return 'cloud';
        if (key === 'CLOUDINARY_API_KEY') return 'key';
        if (key === 'CLOUDINARY_API_SECRET') return 'secret';
        if (key === 'ADMIN_CLERK_USER_IDS') return 'clerk_admin_1';
        if (key === 'NODE_ENV') return 'test';
        return '';
      }),
    };

    service = new AdminService(
      userModel as never,
      propertyModel as never,
      reportModel as never,
      categoryModel as never,
      auditService as never,
      settingsModel as never,
      plansModel as never,
      { readyState: 1 } as never,
      configService as never,
    );
  });

  describe('getOverviewMetrics', () => {
    it('aggregates real counts and activity without demo numbers', async () => {
      userModel.find.mockReturnValue({
        sort: () => ({ limit: () => ({ select: () => ({ lean: () => ({ exec: async () => [{ clerkUserId: 'u1' }] }) }) }) }),
      });
      propertyModel.find.mockReturnValue({
        sort: () => ({ limit: () => ({ select: () => ({ lean: () => ({ exec: async () => [{ _id: 'p1' }] }) }) }) }),
      });

      const result = await service.getOverviewMetrics();
      expect(result.metrics.totalUsers).toBe(10);
      expect(result.metrics.totalProperties).toBe(5);
      expect(result.metrics.pendingReports).toBe(2);
      expect(result.recentUsers).toHaveLength(1);
      expect(result.recentProperties).toHaveLength(1);
    });
  });

  describe('User Management', () => {
    it('prevents an admin from suspending their own account', async () => {
      await expect(
        service.setUserStatus(adminId, adminId, { status: 'suspended', reason: 'Self-test' }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(auditService.recordLog).not.toHaveBeenCalled();
    });

    it('suspends target user and records audit log', async () => {
      const mockUser = {
        clerkUserId: targetUserId,
        accountStatus: 'active',
        save: jest.fn().mockResolvedValue(true),
      };
      userModel.findOne.mockReturnValue({ exec: jest.fn().mockResolvedValue(mockUser) });

      const result = await service.setUserStatus(adminId, targetUserId, {
        status: 'suspended',
        reason: 'Violation of marketplace terms',
      });

      expect(result).toEqual({ success: true, clerkUserId: targetUserId, status: 'suspended' });
      expect(mockUser.accountStatus).toBe('suspended');
      expect(mockUser.save).toHaveBeenCalled();
      expect(auditService.recordLog).toHaveBeenCalledWith(
        adminId,
        'user_suspend',
        'user',
        targetUserId,
        'Violation of marketplace terms',
        { previousStatus: 'active', nextStatus: 'suspended' },
      );
    });

    it('reactivates suspended user and records audit log', async () => {
      const mockUser = {
        clerkUserId: targetUserId,
        accountStatus: 'suspended',
        save: jest.fn().mockResolvedValue(true),
      };
      userModel.findOne.mockReturnValue({ exec: jest.fn().mockResolvedValue(mockUser) });

      const result = await service.setUserStatus(adminId, targetUserId, {
        status: 'active',
        reason: 'Account cleared after review',
      });

      expect(result.status).toBe('active');
      expect(mockUser.accountStatus).toBe('active');
      expect(auditService.recordLog).toHaveBeenCalledWith(
        adminId,
        'user_reactivate',
        'user',
        targetUserId,
        'Account cleared after review',
        { previousStatus: 'suspended', nextStatus: 'active' },
      );
    });
  });

  describe('Property Moderation', () => {
    it('moderates a property to hidden_by_owner and logs the action', async () => {
      const mockProperty = {
        _id: propertyId,
        slug: 'delhi-villa',
        status: 'active',
        save: jest.fn().mockResolvedValue(true),
      };
      propertyModel.findById.mockReturnValue({ exec: jest.fn().mockResolvedValue(mockProperty) });

      const result = await service.moderateProperty(adminId, propertyId, {
        status: 'hidden_by_owner',
        reason: 'Temporary investigation',
      });

      expect(result.status).toBe('hidden_by_owner');
      expect(mockProperty.status).toBe('hidden_by_owner');
      expect(auditService.recordLog).toHaveBeenCalledWith(
        adminId,
        'property_hide',
        'property',
        propertyId,
        'Temporary investigation',
        expect.objectContaining({ slug: 'delhi-villa' }),
      );
    });

    it('removes fraudulent property, sets deletedAt, and logs property_remove', async () => {
      const mockProperty = {
        _id: propertyId,
        slug: 'scam-flat',
        status: 'active',
        deletedAt: null as Date | null,
        save: jest.fn().mockResolvedValue(true),
      };
      propertyModel.findById.mockReturnValue({ exec: jest.fn().mockResolvedValue(mockProperty) });

      const result = await service.moderateProperty(adminId, propertyId, {
        status: 'removed_by_admin',
        reason: 'Confirmed fraudulent listing',
      });

      expect(result.status).toBe('removed_by_admin');
      expect(mockProperty.deletedAt).toBeInstanceOf(Date);
      expect(auditService.recordLog).toHaveBeenCalledWith(
        adminId,
        'property_remove',
        'property',
        propertyId,
        'Confirmed fraudulent listing',
        expect.any(Object),
      );
    });
  });

  describe('Category Administration', () => {
    it('toggles category active status and creates an audit log', async () => {
      const mockCategory = {
        key: 'villa',
        active: true,
        save: jest.fn().mockResolvedValue(true),
      };
      categoryModel.findOne.mockReturnValue({ exec: jest.fn().mockResolvedValue(mockCategory) });

      const result = await service.toggleCategory(adminId, 'villa', false);
      expect(result).toEqual({ success: true, key: 'villa', active: false });
      expect(mockCategory.active).toBe(false);
      expect(auditService.recordLog).toHaveBeenCalledWith(
        adminId,
        'category_toggle',
        'category',
        'villa',
        expect.any(String),
        { previousActive: true, nextActive: false },
      );
    });
  });

  describe('Platform Settings', () => {
    it('returns DB-backed settings and live status indicators without exposing secrets', async () => {
      const savedDoc = {
        key: 'default',
        immediatePublishing: true,
        strictZeroBrokerage: true,
        privateAttachmentsEnforced: true,
        rateLimitEnabled: true,
        autoAuditLogging: true,
        maintenanceMode: false,
        maxPhotosPerListing: 12,
        maxInquiryPerDay: 40,
        updatedAt: new Date('2026-12-01T00:00:00.000Z'),
      };
      settingsModel.findOneAndUpdate.mockReturnValue({
        select: () => ({ lean: () => ({ exec: async () => savedDoc }) }),
      });

      const result = await service.getSettings();
      expect(settingsModel.findOneAndUpdate).toHaveBeenCalledWith(
        { key: 'default' },
        expect.objectContaining({ $setOnInsert: expect.objectContaining({ key: 'default' }) }),
        expect.objectContaining({ upsert: true, new: true }),
      );
      expect(settingsModel.create).not.toHaveBeenCalled();
      expect(result.success).toBe(true);
      expect(result.settings.maxPhotosPerListing).toBe(12);
      expect(result.systemStatus.database).toBe('connected');
      expect(result.systemStatus.clerkAuth).toBe('configured');
      expect(result.systemStatus.mediaStorage).toBe('configured');
      expect(JSON.stringify(result)).not.toContain('sk_test_dummy');
      expect(JSON.stringify(result)).not.toContain('secret');
    });

    it('handles concurrent getSettings calls atomically via upsert', async () => {
      const savedDoc = {
        key: 'default',
        immediatePublishing: true,
        strictZeroBrokerage: true,
        privateAttachmentsEnforced: true,
        rateLimitEnabled: true,
        autoAuditLogging: true,
        maintenanceMode: false,
        maxPhotosPerListing: 15,
        maxInquiryPerDay: 50,
        updatedAt: new Date('2026-12-01T00:00:00.000Z'),
      };
      settingsModel.findOneAndUpdate.mockReturnValue({
        select: () => ({ lean: () => ({ exec: async () => savedDoc }) }),
      });

      const [r1, r2] = await Promise.all([service.getSettings(), service.getSettings()]);
      expect(r1.settings.maxPhotosPerListing).toBe(15);
      expect(r2.settings.maxPhotosPerListing).toBe(15);
      expect(settingsModel.create).not.toHaveBeenCalled();
    });

    it('persists settings updates and records an immutable audit log', async () => {
      settingsModel.findOne.mockReturnValue({
        select: () => ({
          lean: () => ({
            exec: async () => ({ maxPhotosPerListing: 15, maintenanceMode: false }),
          }),
        }),
      });
      settingsModel.findOneAndUpdate.mockReturnValue({
        select: () => ({
          lean: () => ({
            exec: async () => ({
              immediatePublishing: true,
              strictZeroBrokerage: true,
              privateAttachmentsEnforced: true,
              rateLimitEnabled: true,
              autoAuditLogging: true,
              maintenanceMode: true,
              maxPhotosPerListing: 10,
              maxInquiryPerDay: 50,
              updatedAt: new Date('2026-12-02T00:00:00.000Z'),
            }),
          }),
        }),
      });

      const result = await service.updateSettings(adminId, {
        maintenanceMode: true,
        maxPhotosPerListing: 10,
        reason: 'Scheduled maintenance window',
      });

      expect(result.success).toBe(true);
      expect(result.settings.maintenanceMode).toBe(true);
      expect(settingsModel.findOneAndUpdate).toHaveBeenCalled();
      expect(auditService.recordLog).toHaveBeenCalledWith(
        adminId,
        'settings_update',
        'settings',
        'default',
        'Scheduled maintenance window',
        expect.objectContaining({
          next: { maintenanceMode: true, maxPhotosPerListing: 10 },
        }),
      );
    });

    it('rejects empty settings update payload', async () => {
      await expect(service.updateSettings(adminId, {})).rejects.toBeInstanceOf(BadRequestException);
      expect(auditService.recordLog).not.toHaveBeenCalled();
    });
  });

  describe('Monetization Plans', () => {
    it('seeds default plans when empty and returns serialized list', async () => {
      plansModel.distinct.mockReturnValue({ exec: jest.fn().mockResolvedValue([]) });
      plansModel.find.mockReturnValue({
        sort: () => ({
          select: () => ({
            lean: () => ({
              exec: async () => [
                {
                  planId: 'free-community',
                  name: 'Community Free Tier',
                  tagline: '100% Free Forever',
                  priceAmount: 0,
                  billingCycle: 'forever',
                  status: 'active',
                  launchAvailability: 'everywhere',
                  entitlements: ['Zero Brokerage'],
                  features: {
                    zeroBrokerage: true,
                    instantMessaging: true,
                    visitScheduling: true,
                    verifiedBadge: true,
                    maxActiveListings: 10,
                  },
                  sortOrder: 0,
                },
              ],
            }),
          }),
        }),
      });

      const result = await service.listPlans();
      expect(plansModel.updateOne).toHaveBeenCalledTimes(3);
      expect(result.plans).toHaveLength(1);
      expect(result.plans[0].id).toBe('free-community');
      expect(result.monetizationPolicy.commissionFee).toBe(0);
    });

    it('backfills only missing default plans without overwriting existing customized plans', async () => {
      plansModel.distinct.mockReturnValue({ exec: jest.fn().mockResolvedValue(['free-community']) });
      plansModel.find.mockReturnValue({
        sort: () => ({ select: () => ({ lean: () => ({ exec: async () => [] }) }) }),
      });

      await service.listPlans();
      expect(plansModel.updateOne).toHaveBeenCalledTimes(2);
      expect(plansModel.updateOne).not.toHaveBeenCalledWith(
        { planId: 'free-community' },
        expect.anything(),
        expect.anything(),
      );
      expect(plansModel.updateOne).toHaveBeenCalledWith(
        { planId: 'verified-boost' },
        expect.objectContaining({ $setOnInsert: expect.objectContaining({ planId: 'verified-boost' }) }),
        { upsert: true },
      );
      expect(plansModel.updateOne).toHaveBeenCalledWith(
        { planId: 'builder-portfolio' },
        expect.objectContaining({ $setOnInsert: expect.objectContaining({ planId: 'builder-portfolio' }) }),
        { upsert: true },
      );
    });

    it('updates plan status and records plan_update audit log', async () => {
      const mockPlan = {
        planId: 'verified-boost',
        name: 'Owner Direct Boost',
        tagline: 'Featured',
        priceAmount: 0,
        billingCycle: 'launch_free',
        status: 'launch_included',
        launchAvailability: 'selected_cities',
        entitlements: [],
        features: {
          zeroBrokerage: true,
          instantMessaging: true,
          visitScheduling: true,
          verifiedBadge: true,
          maxActiveListings: 25,
        },
        sortOrder: 1,
        save: jest.fn().mockResolvedValue(true),
        toObject() {
          return { ...this };
        },
      };
      plansModel.distinct.mockReturnValue({
        exec: jest.fn().mockResolvedValue(['free-community', 'verified-boost', 'builder-portfolio']),
      });
      plansModel.findOne.mockReturnValue({ exec: jest.fn().mockResolvedValue(mockPlan) });
      plansModel.find.mockReturnValue({
        sort: () => ({ select: () => ({ lean: () => ({ exec: async () => [mockPlan] }) }) }),
      });

      const result = await service.updatePlan(adminId, {
        planId: 'verified-boost',
        updates: { status: 'active' },
      });

      expect(result.success).toBe(true);
      expect(mockPlan.status).toBe('active');
      expect(mockPlan.save).toHaveBeenCalled();
      expect(auditService.recordLog).toHaveBeenCalledWith(
        adminId,
        'plan_update',
        'plan',
        'verified-boost',
        'Updated plan verified-boost',
        { previous: { status: 'launch_included' }, next: { status: 'active' } },
      );
    });

    it('throws NotFoundException when updating a nonexistent plan', async () => {
      plansModel.distinct.mockReturnValue({
        exec: jest.fn().mockResolvedValue(['free-community', 'verified-boost', 'builder-portfolio']),
      });
      plansModel.findOne.mockReturnValue({ exec: jest.fn().mockResolvedValue(null) });

      await expect(
        service.updatePlan(adminId, { planId: 'does-not-exist', updates: { status: 'active' } }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });
});
