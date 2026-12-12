export const DEFAULT_FREE_PLAN_ID = 'free-community';

export const ENTITLEMENT_CACHE_TTL_MS = 30_000;

export const MAX_ALLOWED_LISTING_LIMIT = 10_000;

export const ENTITLEMENT_ERROR_CODES = {
  LIMIT_REACHED: 'ENTITLEMENT_LIMIT_REACHED',
  FEATURE_DISABLED: 'ENTITLEMENT_FEATURE_DISABLED',
} as const;

export type EntitlementFeatureKey =
  | 'zeroBrokerage'
  | 'instantMessaging'
  | 'visitScheduling'
  | 'verifiedBadge';

export interface EffectivePlanFeatures {
  zeroBrokerage: boolean;
  instantMessaging: boolean;
  visitScheduling: boolean;
  verifiedBadge: boolean;
  maxActiveListings: number;
}

export interface EffectivePlanSnapshot {
  id: string;
  name: string;
  status: 'active' | 'launch_included' | 'disabled';
  features: EffectivePlanFeatures;
}

/**
 * Conservative fallback used ONLY when the `admin_plans` collection has not yet
 * been seeded with `free-community`. Never grants unlimited access.
 */
export const SAFE_FALLBACK_FREE_PLAN: EffectivePlanSnapshot = {
  id: DEFAULT_FREE_PLAN_ID,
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

/**
 * Fail-closed snapshot returned when a plan is disabled or contains malformed
 * database values. Never grants privileges or unlimited quota.
 */
export const DISABLED_PLAN_FEATURES: EffectivePlanFeatures = {
  zeroBrokerage: false,
  instantMessaging: false,
  visitScheduling: false,
  verifiedBadge: false,
  maxActiveListings: 0,
};

export function isValidActivePlanStatus(
  status: unknown,
): status is 'active' | 'launch_included' {
  return status === 'active' || status === 'launch_included';
}

export function parseStrictBooleanFlag(value: unknown): boolean {
  return value === true;
}

export function parseSafeListingLimit(value: unknown): number {
  if (
    typeof value !== 'number' ||
    !Number.isFinite(value) ||
    !Number.isInteger(value) ||
    value < 0 ||
    value > MAX_ALLOWED_LISTING_LIMIT
  ) {
    return 0;
  }
  return value;
}
