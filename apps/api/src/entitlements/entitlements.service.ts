import { ForbiddenException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AdminPlan, AdminPlanDocument } from '../admin/schemas/admin-plan.schema';
import { Property, PropertyDocument } from '../properties/schemas/property.schema';
import { UserProfile, UserProfileDocument } from '../users/schemas/user-profile.schema';
import {
  DEFAULT_FREE_PLAN_ID,
  DISABLED_PLAN_FEATURES,
  ENTITLEMENT_CACHE_TTL_MS,
  ENTITLEMENT_ERROR_CODES,
  EffectivePlanSnapshot,
  EntitlementFeatureKey,
  SAFE_FALLBACK_FREE_PLAN,
  isValidActivePlanStatus,
  parseSafeListingLimit,
  parseStrictBooleanFlag,
} from './entitlements.constants';

interface CachedPlanEntry {
  plan: AdminPlan | null;
  expiresAt: number;
}

export interface UserEntitlementsResponse {
  plan: {
    id: string;
    name: string;
    status: 'active' | 'launch_included' | 'disabled';
  };
  features: {
    zeroBrokerage: boolean;
    instantMessaging: boolean;
    visitScheduling: boolean;
    verifiedBadge: boolean;
  };
  limits: {
    maxActiveListings: number;
  };
  usage: {
    activeListings: number;
    hiddenListings: number;
    countedListings: number;
    remainingListings: number;
  };
}

@Injectable()
export class EntitlementsService {
  private readonly planCache = new Map<string, CachedPlanEntry>();

  constructor(
    @InjectModel(AdminPlan.name) private readonly plans: Model<AdminPlanDocument>,
    @InjectModel(UserProfile.name) private readonly users: Model<UserProfileDocument>,
    @InjectModel(Property.name) private readonly properties: Model<PropertyDocument>,
  ) {}

  invalidatePlanCache(planId?: string): void {
    if (planId) {
      this.planCache.delete(planId.trim().toLowerCase());
      return;
    }
    this.planCache.clear();
  }

  private async fetchPlanCached(planId: string): Promise<AdminPlan | null> {
    const normalized = planId.trim().toLowerCase();
    const now = Date.now();
    const cached = this.planCache.get(normalized);
    if (cached && cached.expiresAt > now) {
      return cached.plan;
    }

    const plan = await this.plans
      .findOne({ planId: normalized })
      .select('-__v')
      .lean<AdminPlan>()
      .exec();

    this.planCache.set(normalized, {
      plan: plan ?? null,
      expiresAt: now + ENTITLEMENT_CACHE_TTL_MS,
    });
    return plan ?? null;
  }

  private toSnapshot(plan: AdminPlan): EffectivePlanSnapshot {
    const safeId = typeof plan?.planId === 'string' && plan.planId.trim() ? plan.planId.trim().toLowerCase() : 'invalid';
    const safeName = typeof plan?.name === 'string' && plan.name.trim() ? plan.name.trim() : 'Unavailable Plan';

    if (!plan || typeof plan !== 'object' || !isValidActivePlanStatus(plan.status)) {
      return {
        id: safeId,
        name: safeName,
        status: 'disabled',
        features: { ...DISABLED_PLAN_FEATURES },
      };
    }

    const rawFeatures = plan.features;
    if (!rawFeatures || typeof rawFeatures !== 'object' || Array.isArray(rawFeatures)) {
      return {
        id: safeId,
        name: safeName,
        status: 'disabled',
        features: { ...DISABLED_PLAN_FEATURES },
      };
    }

    return {
      id: safeId,
      name: safeName,
      status: plan.status,
      features: {
        zeroBrokerage: parseStrictBooleanFlag(rawFeatures.zeroBrokerage),
        instantMessaging: parseStrictBooleanFlag(rawFeatures.instantMessaging),
        visitScheduling: parseStrictBooleanFlag(rawFeatures.visitScheduling),
        verifiedBadge: parseStrictBooleanFlag(rawFeatures.verifiedBadge),
        maxActiveListings: parseSafeListingLimit(rawFeatures.maxActiveListings),
      },
    };
  }

  async resolveEffectivePlan(userId: string): Promise<EffectivePlanSnapshot> {
    const profile = await this.users
      .findOne({ clerkUserId: userId })
      .select('planId')
      .lean<{ planId?: string }>()
      .exec();

    const assignedPlanId =
      typeof profile?.planId === 'string' && profile.planId.trim()
        ? profile.planId.trim().toLowerCase()
        : DEFAULT_FREE_PLAN_ID;

    if (assignedPlanId !== DEFAULT_FREE_PLAN_ID) {
      const assigned = await this.fetchPlanCached(assignedPlanId);
      // If an assigned plan document exists, validate it strictly (fail-closed if
      // disabled or corrupted — never silently upgrade to the Free plan quota).
      if (assigned) {
        return this.toSnapshot(assigned);
      }
      // If the assigned plan ID does not exist in admin_plans at all, fail closed.
      return {
        id: assignedPlanId,
        name: 'Unavailable Plan',
        status: 'disabled',
        features: { ...DISABLED_PLAN_FEATURES },
      };
    }

    const freePlan = await this.fetchPlanCached(DEFAULT_FREE_PLAN_ID);
    if (!freePlan) {
      // Conservative fallback when admin_plans has not been seeded yet.
      return {
        ...SAFE_FALLBACK_FREE_PLAN,
        features: { ...SAFE_FALLBACK_FREE_PLAN.features },
      };
    }

    return this.toSnapshot(freePlan);
  }

  /**
   * Listing quota counting policy:
   * - Counts both `active` and `hidden_by_owner` listings with `deletedAt: null`
   *   so owners cannot bypass quotas by hiding and republishing.
   * - Excludes `deleted`, `deletedAt != null`, and `removed_by_admin`.
   */
  async getListingUsage(ownerId: string): Promise<{
    activeListings: number;
    hiddenListings: number;
    countedListings: number;
  }> {
    const [activeListings, hiddenListings] = await Promise.all([
      this.properties.countDocuments({ ownerId, deletedAt: null, status: 'active' }).exec(),
      this.properties.countDocuments({ ownerId, deletedAt: null, status: 'hidden_by_owner' }).exec(),
    ]);

    return {
      activeListings,
      hiddenListings,
      countedListings: activeListings + hiddenListings,
    };
  }

  async getUserEntitlements(userId: string): Promise<UserEntitlementsResponse> {
    const [plan, usage] = await Promise.all([
      this.resolveEffectivePlan(userId),
      this.getListingUsage(userId),
    ]);

    const limit = plan.features.maxActiveListings;
    return {
      plan: {
        id: plan.id,
        name: plan.name,
        status: plan.status,
      },
      features: {
        zeroBrokerage: plan.features.zeroBrokerage,
        instantMessaging: plan.features.instantMessaging,
        visitScheduling: plan.features.visitScheduling,
        verifiedBadge: plan.features.verifiedBadge,
      },
      limits: {
        maxActiveListings: limit,
      },
      usage: {
        activeListings: usage.activeListings,
        hiddenListings: usage.hiddenListings,
        countedListings: usage.countedListings,
        remainingListings: Math.max(0, limit - usage.countedListings),
      },
    };
  }

  async assertCanCreateListing(ownerId: string): Promise<void> {
    const [plan, usage] = await Promise.all([
      this.resolveEffectivePlan(ownerId),
      this.getListingUsage(ownerId),
    ]);

    const limit = parseSafeListingLimit(plan.features.maxActiveListings);
    if (limit <= 0 || usage.countedListings >= limit) {
      throw new ForbiddenException({
        statusCode: 403,
        code: ENTITLEMENT_ERROR_CODES.LIMIT_REACHED,
        message:
          limit <= 0
            ? `Listing creation is currently unavailable on your plan (${plan.name}).`
            : `You have reached your plan limit of ${limit} listings (${usage.countedListings} currently counted). Delete an existing listing to create a new one.`,
        planId: plan.id,
        limit,
        currentUsage: usage.countedListings,
        remaining: 0,
      });
    }
  }

  async assertFeatureEnabled(
    userId: string,
    feature: Extract<EntitlementFeatureKey, 'instantMessaging' | 'visitScheduling'>,
  ): Promise<void> {
    const plan = await this.resolveEffectivePlan(userId);
    if (!plan.features[feature]) {
      const label = feature === 'instantMessaging' ? 'Instant messaging' : 'Visit scheduling';
      throw new ForbiddenException({
        statusCode: 403,
        code: ENTITLEMENT_ERROR_CODES.FEATURE_DISABLED,
        message: `${label} is not enabled on your current plan (${plan.name}).`,
        feature,
        planId: plan.id,
      });
    }
  }
}
