import { ForbiddenException } from '@nestjs/common';
import { EntitlementsService } from './entitlements.service';
import { ENTITLEMENT_ERROR_CODES } from './entitlements.constants';
import { PropertiesService } from '../properties/properties.service';
import { VisitRequestsService } from '../properties/visit-requests.service';

describe('EntitlementsService', () => {
  let service: EntitlementsService;
  let plansModel: { findOne: jest.Mock };
  let usersModel: { findOne: jest.Mock };
  let propertiesModel: { countDocuments: jest.Mock };

  const freePlan = {
    planId: 'free-community',
    name: 'Community Free Tier',
    status: 'active',
    features: {
      zeroBrokerage: true,
      instantMessaging: true,
      visitScheduling: true,
      verifiedBadge: true,
      maxActiveListings: 10,
    },
  };

  const mockFindOne = (doc: unknown) => ({
    select: () => ({ lean: () => ({ exec: async () => doc }) }),
  });

  beforeEach(() => {
    jest.clearAllMocks();
    plansModel = { findOne: jest.fn() };
    usersModel = { findOne: jest.fn() };
    propertiesModel = { countDocuments: jest.fn() };
    service = new EntitlementsService(
      plansModel as never,
      usersModel as never,
      propertiesModel as never,
    );
  });

  it('resolves existing user without explicit planId to free-community', async () => {
    usersModel.findOne.mockReturnValue(mockFindOne({}));
    plansModel.findOne.mockReturnValue(mockFindOne(freePlan));
    propertiesModel.countDocuments
      .mockReturnValueOnce({ exec: async () => 3 })
      .mockReturnValueOnce({ exec: async () => 2 });

    const res = await service.getUserEntitlements('user_existing');
    expect(res.plan).toEqual({
      id: 'free-community',
      name: 'Community Free Tier',
      status: 'active',
    });
    expect(res.limits.maxActiveListings).toBe(10);
    expect(res.usage).toEqual({
      activeListings: 3,
      hiddenListings: 2,
      countedListings: 5,
      remainingListings: 5,
    });
  });

  it('resolves new user with no profile document yet to free-community', async () => {
    usersModel.findOne.mockReturnValue(mockFindOne(null));
    plansModel.findOne.mockReturnValue(mockFindOne(freePlan));

    const effective = await service.resolveEffectivePlan('user_new');
    expect(effective.id).toBe('free-community');
    expect(effective.features.maxActiveListings).toBe(10);
  });

  it('fails closed when assigned plan is disabled (does not silently grant Free plan quota)', async () => {
    usersModel.findOne.mockReturnValue(mockFindOne({ planId: 'builder-portfolio' }));
    plansModel.findOne.mockReturnValueOnce(
      mockFindOne({ ...freePlan, planId: 'builder-portfolio', status: 'disabled' }),
    );

    const effective = await service.resolveEffectivePlan('user_disabled_plan');
    expect(effective.id).toBe('builder-portfolio');
    expect(effective.status).toBe('disabled');
    expect(effective.features.zeroBrokerage).toBe(false);
    expect(effective.features.maxActiveListings).toBe(0);
    expect(effective.features.instantMessaging).toBe(false);
    expect(effective.features.visitScheduling).toBe(false);
    expect(effective.features.verifiedBadge).toBe(false);
  });

  it('fails closed when assigned plan ID does not exist in admin_plans', async () => {
    usersModel.findOne.mockReturnValue(mockFindOne({ planId: 'nonexistent-tier' }));
    plansModel.findOne.mockReturnValueOnce(mockFindOne(null));

    const effective = await service.resolveEffectivePlan('user_bad_plan');
    expect(effective.id).toBe('nonexistent-tier');
    expect(effective.status).toBe('disabled');
    expect(effective.features.maxActiveListings).toBe(0);
    expect(effective.features.instantMessaging).toBe(false);
  });

  it('fails closed on malformed maxActiveListings values (NaN, Infinity, negative, string)', async () => {
    const badLimits: unknown[] = [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, -5, 'unlimited', '10', 1.5, 999_999, null, undefined];

    for (const badLimit of badLimits) {
      service.invalidatePlanCache();
      usersModel.findOne.mockReturnValue(mockFindOne({ planId: 'custom-plan' }));
      plansModel.findOne.mockReturnValue(
        mockFindOne({
          ...freePlan,
          planId: 'custom-plan',
          features: { ...freePlan.features, maxActiveListings: badLimit },
        }),
      );
      propertiesModel.countDocuments
        .mockReturnValueOnce({ exec: async () => 0 })
        .mockReturnValueOnce({ exec: async () => 0 });

      const effective = await service.resolveEffectivePlan('user_corrupt_limit');
      expect(effective.features.maxActiveListings).toBe(0);

      await expect(service.assertCanCreateListing('user_corrupt_limit')).rejects.toMatchObject({
        status: 403,
        response: expect.objectContaining({
          code: ENTITLEMENT_ERROR_CODES.LIMIT_REACHED,
          limit: 0,
          remaining: 0,
        }),
      });
    }
  });

  it('fails closed when plan features object is missing or malformed', async () => {
    for (const badFeatures of [undefined, null, 'invalid', 123, []]) {
      service.invalidatePlanCache();
      usersModel.findOne.mockReturnValue(mockFindOne({ planId: 'corrupt-features' }));
      plansModel.findOne.mockReturnValue(
        mockFindOne({
          planId: 'corrupt-features',
          name: 'Corrupt Plan',
          status: 'active',
          features: badFeatures,
        }),
      );

      const effective = await service.resolveEffectivePlan('user_corrupt');
      expect(effective.status).toBe('disabled');
      expect(effective.features.zeroBrokerage).toBe(false);
      expect(effective.features.maxActiveListings).toBe(0);
      expect(effective.features.instantMessaging).toBe(false);
      expect(effective.features.visitScheduling).toBe(false);
      expect(effective.features.verifiedBadge).toBe(false);
    }
  });

  it('parses feature flags strictly so malformed truthy values never enable features', async () => {
    usersModel.findOne.mockReturnValue(mockFindOne({ planId: 'malformed-flags' }));
    plansModel.findOne.mockReturnValue(
      mockFindOne({
        planId: 'malformed-flags',
        name: 'Malformed Flags Plan',
        status: 'active',
        features: {
          zeroBrokerage: 'false',
          instantMessaging: 'true',
          visitScheduling: 1,
          verifiedBadge: {},
          maxActiveListings: 5,
        },
      }),
    );

    const effective = await service.resolveEffectivePlan('user_flags');
    expect(effective.features.zeroBrokerage).toBe(false);
    expect(effective.features.instantMessaging).toBe(false);
    expect(effective.features.visitScheduling).toBe(false);
    expect(effective.features.verifiedBadge).toBe(false);
    expect(effective.features.maxActiveListings).toBe(5);
  });

  it('fails closed when plan status is malformed', async () => {
    usersModel.findOne.mockReturnValue(mockFindOne({ planId: 'bad-status' }));
    plansModel.findOne.mockReturnValue(
      mockFindOne({ ...freePlan, planId: 'bad-status', status: 'ENABLED_ADMIN' }),
    );

    const effective = await service.resolveEffectivePlan('user_status');
    expect(effective.status).toBe('disabled');
    expect(effective.features.maxActiveListings).toBe(0);
    expect(effective.features.instantMessaging).toBe(false);
  });

  it('preserves valid launch_included / higher-tier plan configurations', async () => {
    usersModel.findOne.mockReturnValue(mockFindOne({ planId: 'verified-boost' }));
    plansModel.findOne.mockReturnValue(
      mockFindOne({
        planId: 'verified-boost',
        name: 'Owner Direct Boost',
        status: 'launch_included',
        features: {
          zeroBrokerage: true,
          instantMessaging: true,
          visitScheduling: true,
          verifiedBadge: true,
          maxActiveListings: 25,
        },
      }),
    );

    const effective = await service.resolveEffectivePlan('user_boost');
    expect(effective).toEqual({
      id: 'verified-boost',
      name: 'Owner Direct Boost',
      status: 'launch_included',
      features: {
        zeroBrokerage: true,
        instantMessaging: true,
        visitScheduling: true,
        verifiedBadge: true,
        maxActiveListings: 25,
      },
    });
  });

  it('fails closed when the Free plan itself is disabled by an administrator', async () => {
    usersModel.findOne.mockReturnValue(mockFindOne({ planId: 'free-community' }));
    plansModel.findOne.mockReturnValue(mockFindOne({ ...freePlan, status: 'disabled' }));

    const effective = await service.resolveEffectivePlan('user_1');
    expect(effective.status).toBe('disabled');
    expect(effective.features.zeroBrokerage).toBe(false);
    expect(effective.features.maxActiveListings).toBe(0);
    expect(effective.features.instantMessaging).toBe(false);
    expect(effective.features.visitScheduling).toBe(false);
    expect(effective.features.verifiedBadge).toBe(false);
  });

  it('uses conservative safe fallback when admin_plans is unseeded (never unlimited)', async () => {
    usersModel.findOne.mockReturnValue(mockFindOne(null));
    plansModel.findOne.mockReturnValue(mockFindOne(null));

    const effective = await service.resolveEffectivePlan('user_1');
    expect(effective.id).toBe('free-community');
    expect(effective.features.maxActiveListings).toBe(10);
    expect(Number.isFinite(effective.features.maxActiveListings)).toBe(true);
  });

  it('counts hidden_by_owner listings toward quota so hiding cannot bypass limits', async () => {
    usersModel.findOne.mockReturnValue(mockFindOne({ planId: 'free-community' }));
    plansModel.findOne.mockReturnValue(mockFindOne(freePlan));
    // 6 active + 4 hidden = 10 counted (limit 10)
    propertiesModel.countDocuments
      .mockReturnValueOnce({ exec: async () => 6 })
      .mockReturnValueOnce({ exec: async () => 4 });

    await expect(service.assertCanCreateListing('user_1')).rejects.toMatchObject({
      response: expect.objectContaining({
        code: ENTITLEMENT_ERROR_CODES.LIMIT_REACHED,
        limit: 10,
        currentUsage: 10,
        remaining: 0,
      }),
    });
  });

  it('allows creating a listing when usage is below limit', async () => {
    usersModel.findOne.mockReturnValue(mockFindOne({ planId: 'free-community' }));
    plansModel.findOne.mockReturnValue(mockFindOne(freePlan));
    propertiesModel.countDocuments
      .mockReturnValueOnce({ exec: async () => 9 })
      .mockReturnValueOnce({ exec: async () => 0 });

    await expect(service.assertCanCreateListing('user_1')).resolves.toBeUndefined();
  });

  it('reflects admin plan updates immediately after cache invalidation', async () => {
    usersModel.findOne.mockReturnValue(mockFindOne({ planId: 'free-community' }));
    plansModel.findOne.mockReturnValueOnce(mockFindOne(freePlan));

    const first = await service.resolveEffectivePlan('user_1');
    expect(first.features.maxActiveListings).toBe(10);

    // Admin updates free-community limit to 3 and invalidates cache
    service.invalidatePlanCache('free-community');
    plansModel.findOne.mockReturnValueOnce(
      mockFindOne({ ...freePlan, features: { ...freePlan.features, maxActiveListings: 3 } }),
    );

    const second = await service.resolveEffectivePlan('user_1');
    expect(second.features.maxActiveListings).toBe(3);
  });

  it('blocks new messaging when instantMessaging is disabled', async () => {
    usersModel.findOne.mockReturnValue(mockFindOne({ planId: 'free-community' }));
    plansModel.findOne.mockReturnValue(
      mockFindOne({ ...freePlan, features: { ...freePlan.features, instantMessaging: false } }),
    );

    await expect(service.assertFeatureEnabled('user_1', 'instantMessaging')).rejects.toMatchObject({
      response: expect.objectContaining({
        code: ENTITLEMENT_ERROR_CODES.FEATURE_DISABLED,
        feature: 'instantMessaging',
      }),
    });
  });

  it('blocks new visit request when visitScheduling is disabled while preserving status updates', async () => {
    usersModel.findOne.mockReturnValue(mockFindOne({ planId: 'free-community' }));
    plansModel.findOne.mockReturnValue(
      mockFindOne({ ...freePlan, features: { ...freePlan.features, visitScheduling: false } }),
    );

    const visitDoc = {
      _id: '507f1f77bcf86cd799439012',
      userId: 'buyer_1',
      propertyId: '507f1f77bcf86cd799439011',
      status: 'requested',
      save: jest.fn().mockResolvedValue(true),
      toObject() {
        return { ...this };
      },
    };
    const mockVisitModel = {
      findById: jest.fn().mockReturnValue({ exec: async () => visitDoc }),
      create: jest.fn(),
    };
    const mockPropModel = {
      findOne: jest.fn().mockReturnValue({
        select: () => ({ lean: () => ({ exec: async () => ({ _id: '507f1f77bcf86cd799439011', ownerId: 'owner_1' }) }) }),
      }),
    };

    const visitService = new VisitRequestsService(mockVisitModel as never, mockPropModel as never, service);
    await expect(
      visitService.create('buyer_1', '507f1f77bcf86cd799439011', {
        preferredDate: '2026-12-20',
        preferredTime: '11:00',
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(mockVisitModel.create).not.toHaveBeenCalled();

    // Existing visit request management remains intact
    const updated = await visitService.updateStatus('owner_1', '507f1f77bcf86cd799439012', 'confirmed');
    expect(updated.status).toBe('confirmed');
  });

  it('allows editing, hiding, and deleting existing listings even after hitting quota', async () => {
    usersModel.findOne.mockReturnValue(mockFindOne({ planId: 'free-community' }));
    plansModel.findOne.mockReturnValue(mockFindOne(freePlan));
    propertiesModel.countDocuments
      .mockReturnValue({ exec: async () => 10 });

    const propertyModel = {
      create: jest.fn(),
      findOneAndUpdate: jest.fn().mockReturnValue({
        select: () => ({ lean: () => ({ exec: async () => ({ _id: '507f1f77bcf86cd799439011', status: 'active' }) }) }),
      }),
    };
    const propService = new PropertiesService(propertyModel as never, undefined, service);

    await expect(
      propService.create('owner_1', {
        title: 'Over Quota Home',
        description: 'Should fail',
        categoryId: 'apartment',
        listingType: 'sale',
        priceAmount: 5000000,
        location: { state: 'Punjab', city: 'Amritsar' },
        areaValue: 1200,
        areaUnit: 'sqft',
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(propertyModel.create).not.toHaveBeenCalled();

    await expect(
      propService.updateMine('owner_1', '507f1f77bcf86cd799439011', { title: 'Edited Title' }),
    ).resolves.toBeTruthy();
    await expect(
      propService.setVisibilityMine('owner_1', '507f1f77bcf86cd799439011', false),
    ).resolves.toBeTruthy();
    await expect(
      propService.removeMine('owner_1', '507f1f77bcf86cd799439011'),
    ).resolves.toBeTruthy();
  });
});
