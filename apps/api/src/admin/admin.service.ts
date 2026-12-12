import { BadRequestException, Injectable, NotFoundException, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, FilterQuery, Model } from 'mongoose';
import { UserProfile, UserProfileDocument } from '../users/schemas/user-profile.schema';
import { Property, PropertyDocument } from '../properties/schemas/property.schema';
import { PropertyReport, PropertyReportDocument } from '../properties/schemas/property-report.schema';
import { PropertyCategory, PropertyCategoryDocument } from '../categories/schemas/property-category.schema';
import { PlatformSettings, PlatformSettingsDocument } from './schemas/platform-settings.schema';
import { AdminPlan, AdminPlanDocument } from './schemas/admin-plan.schema';
import { AdminAuditService } from './admin-audit.service';
import { EntitlementsService } from '../entitlements/entitlements.service';
import {
  ListAdminPropertiesQueryDto,
  ListUsersQueryDto,
  ModeratePropertyStatusDto,
  PlanUpdatesDto,
  UpdateCategoryDto,
  UpdatePlanRequestDto,
  UpdatePlatformSettingsDto,
  UpdateUserStatusDto,
} from './dto/admin.dto';

const DEFAULT_SETTINGS = {
  key: 'default',
  immediatePublishing: true,
  strictZeroBrokerage: true,
  privateAttachmentsEnforced: true,
  rateLimitEnabled: true,
  autoAuditLogging: true,
  maintenanceMode: false,
  maxPhotosPerListing: 15,
  maxInquiryPerDay: 50,
};

const DEFAULT_PLANS = [
  {
    planId: 'free-community',
    name: 'Community Free Tier',
    tagline: '100% Free Forever',
    priceAmount: 0,
    billingCycle: 'forever',
    status: 'active' as const,
    launchAvailability: 'everywhere',
    entitlements: [
      'Unlimited Search & Browse',
      'Direct Owner Chat & Phone',
      'Saved Homes Shortlisting',
      'Post Free Verified Listings',
      'P2P Visit Request Scheduling',
      '0% Brokerage & Zero Platform Markups',
    ],
    features: {
      zeroBrokerage: true,
      instantMessaging: true,
      visitScheduling: true,
      verifiedBadge: true,
      maxActiveListings: 10,
    },
    sortOrder: 0,
  },
  {
    planId: 'verified-boost',
    name: 'Owner Direct Boost',
    tagline: 'Featured Placement for Verified Owners',
    priceAmount: 0,
    billingCycle: 'launch_free',
    status: 'launch_included' as const,
    launchAvailability: 'selected_cities',
    entitlements: [
      'Top-of-Search Category Highlighting',
      'Priority Verification Review',
      'Automated Visit Reminders',
      'Detailed Buyer Inquiry Insights',
      'Zero Commission Guarantee',
    ],
    features: {
      zeroBrokerage: true,
      instantMessaging: true,
      visitScheduling: true,
      verifiedBadge: true,
      maxActiveListings: 25,
    },
    sortOrder: 1,
  },
  {
    planId: 'builder-portfolio',
    name: 'Developer & Builder Portfolio',
    tagline: 'Multi-Unit Direct Inventory Showcase',
    priceAmount: 0,
    billingCycle: 'launch_partner',
    status: 'launch_included' as const,
    launchAvailability: 'pan_india',
    entitlements: [
      'Dedicated Builder Showcase Page',
      'Floorplan & Video Tour Embeds',
      'Direct Sales Team Routing',
      'Bulk CSV Inventory Sync',
      'Zero Brokerage Guarantee',
    ],
    features: {
      zeroBrokerage: true,
      instantMessaging: true,
      visitScheduling: true,
      verifiedBadge: true,
      maxActiveListings: 100,
    },
    sortOrder: 2,
  },
];

@Injectable()
export class AdminService {
  constructor(
    @InjectModel(UserProfile.name) private readonly users: Model<UserProfileDocument>,
    @InjectModel(Property.name) private readonly properties: Model<PropertyDocument>,
    @InjectModel(PropertyReport.name) private readonly reports: Model<PropertyReportDocument>,
    @InjectModel(PropertyCategory.name) private readonly categories: Model<PropertyCategoryDocument>,
    private readonly audit: AdminAuditService,
    @InjectModel(PlatformSettings.name) private readonly settingsModel: Model<PlatformSettingsDocument>,
    @InjectModel(AdminPlan.name) private readonly plansModel: Model<AdminPlanDocument>,
    @Optional() @InjectConnection() private readonly connection?: Connection,
    @Optional() private readonly config?: ConfigService,
    @Optional() private readonly entitlementsService?: EntitlementsService,
  ) {}

  async getOverviewMetrics() {
    const [
      totalUsers,
      activeUsers,
      suspendedUsers,
      totalProperties,
      activeListings,
      hiddenListings,
      removedListings,
      pendingReports,
      resolvedReports,
      recentUsers,
      recentProperties,
      recentAuditLogs,
    ] = await Promise.all([
      this.users.countDocuments().exec(),
      this.users.countDocuments({ accountStatus: 'active' }).exec(),
      this.users.countDocuments({ accountStatus: 'suspended' }).exec(),
      this.properties.countDocuments({ deletedAt: null }).exec(),
      this.properties.countDocuments({ status: 'active', deletedAt: null }).exec(),
      this.properties.countDocuments({ status: 'hidden_by_owner', deletedAt: null }).exec(),
      this.properties.countDocuments({ status: 'removed_by_admin' }).exec(),
      this.reports.countDocuments({ status: { $in: ['open', 'reviewing'] } }).exec(),
      this.reports.countDocuments({ status: 'resolved' }).exec(),
      this.users.find().sort({ createdAt: -1 }).limit(5).select('-__v').lean().exec(),
      this.properties.find({ deletedAt: null }).sort({ createdAt: -1 }).limit(5).select('-__v').lean().exec(),
      this.audit.listLogs({ limit: 5 }),
    ]);

    return {
      metrics: {
        totalUsers,
        activeUsers,
        suspendedUsers,
        totalProperties,
        activeListings,
        hiddenListings,
        removedListings,
        pendingReports,
        resolvedReports,
      },
      recentUsers,
      recentProperties,
      recentAuditLogs: recentAuditLogs.items,
    };
  }

  async listUsers(query: ListUsersQueryDto) {
    const filter: FilterQuery<UserProfileDocument> = {};
    if (query.role) filter.role = query.role;
    if (query.status) filter.accountStatus = query.status;
    if (query.q) {
      const regex = new RegExp(this.escapeRegex(query.q), 'i');
      filter.$or = [{ name: regex }, { email: regex }, { phone: regex }, { city: regex }, { clerkUserId: regex }];
    }

    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(100, Math.max(1, query.limit ?? 20));

    const [items, total] = await Promise.all([
      this.users
        .find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .select('-__v')
        .lean()
        .exec(),
      this.users.countDocuments(filter).exec(),
    ]);

    return { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
  }

  async getUserDetails(clerkUserId: string) {
    const user = await this.users.findOne({ clerkUserId }).select('-__v').lean().exec();
    if (!user) throw new NotFoundException('User account not found.');

    const listings = await this.properties
      .find({ ownerId: clerkUserId })
      .sort({ createdAt: -1 })
      .select('-__v')
      .lean()
      .exec();

    return { user, listings, listingsCount: listings.length };
  }

  async setUserStatus(adminUserId: string, targetClerkUserId: string, input: UpdateUserStatusDto) {
    if (adminUserId === targetClerkUserId) {
      throw new BadRequestException('Admins cannot suspend their own account.');
    }

    const user = await this.users.findOne({ clerkUserId: targetClerkUserId }).exec();
    if (!user) throw new NotFoundException('User account not found.');

    const previousStatus = user.accountStatus;
    user.accountStatus = input.status;
    await user.save();

    const action = input.status === 'suspended' ? 'user_suspend' : 'user_reactivate';
    await this.audit.recordLog(adminUserId, action, 'user', targetClerkUserId, input.reason, {
      previousStatus,
      nextStatus: input.status,
    });

    return { success: true, clerkUserId: targetClerkUserId, status: input.status };
  }

  async listProperties(query: ListAdminPropertiesQueryDto) {
    const filter: FilterQuery<PropertyDocument> = {};
    if (query.status) {
      filter.status = query.status;
    }
    if (query.city) {
      filter['location.city'] = new RegExp(this.escapeRegex(query.city), 'i');
    }
    if (query.ownerId) {
      filter.ownerId = query.ownerId;
    }
    if (query.q) {
      const regex = new RegExp(this.escapeRegex(query.q), 'i');
      filter.$or = [{ title: regex }, { description: regex }, { slug: regex }, { 'location.locality': regex }];
    }

    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(100, Math.max(1, query.limit ?? 20));

    const [items, total] = await Promise.all([
      this.properties
        .find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .select('-__v')
        .lean()
        .exec(),
      this.properties.countDocuments(filter).exec(),
    ]);

    return { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
  }

  async getPropertyDetails(propertyId: string) {
    const mongoose = await import('mongoose');
    if (!mongoose.isValidObjectId(propertyId)) throw new NotFoundException('Property not found.');

    const property = await this.properties.findById(propertyId).select('-__v').lean().exec();
    if (!property) throw new NotFoundException('Property not found.');

    const [owner, reports] = await Promise.all([
      this.users.findOne({ clerkUserId: property.ownerId }).select('clerkUserId name email phone city imageUrl role accountStatus').lean().exec(),
      this.reports.find({ propertyId }).sort({ createdAt: -1 }).select('-__v').lean().exec(),
    ]);

    return { property, owner, reports };
  }

  async moderateProperty(adminUserId: string, propertyId: string, input: ModeratePropertyStatusDto) {
    const mongoose = await import('mongoose');
    if (!mongoose.isValidObjectId(propertyId)) throw new NotFoundException('Property not found.');

    const property = await this.properties.findById(propertyId).exec();
    if (!property) throw new NotFoundException('Property not found.');

    const previousStatus = property.status;
    property.status = input.status;
    if (input.status === 'removed_by_admin') {
      property.deletedAt = new Date();
    } else if (previousStatus === 'removed_by_admin' && input.status === 'active') {
      property.deletedAt = null;
    }
    await property.save();

    const action = input.status === 'active' ? 'property_restore' : input.status === 'hidden_by_owner' ? 'property_hide' : 'property_remove';
    await this.audit.recordLog(adminUserId, action, 'property', propertyId, input.reason, {
      previousStatus,
      nextStatus: input.status,
      slug: property.slug,
    });

    return { success: true, propertyId, status: input.status };
  }

  async listCategories() {
    return this.categories.find().sort({ sortOrder: 1, label: 1 }).select('-__v').lean().exec();
  }

  async toggleCategory(adminUserId: string, key: string, active: boolean) {
    const category = await this.categories.findOne({ key }).exec();
    if (!category) throw new NotFoundException('Category not found.');

    const previous = category.active;
    category.active = active;
    await category.save();

    await this.audit.recordLog(adminUserId, 'category_toggle', 'category', key, `Category ${key} set to ${active ? 'active' : 'inactive'}`, {
      previousActive: previous,
      nextActive: active,
    });

    return { success: true, key, active };
  }

  async updateCategory(adminUserId: string, key: string, input: UpdateCategoryDto) {
    const category = await this.categories.findOne({ key }).exec();
    if (!category) throw new NotFoundException('Category not found.');

    if (input.label !== undefined) category.label = input.label.trim();
    if (input.icon !== undefined) category.icon = input.icon.trim();
    if (input.sortOrder !== undefined) category.sortOrder = input.sortOrder;
    await category.save();

    await this.audit.recordLog(adminUserId, 'category_update', 'category', key, `Updated category ${key}`, {
      label: category.label,
      icon: category.icon,
      sortOrder: category.sortOrder,
    });

    return { success: true, category: category.toObject() };
  }

  async getSettings() {
    const settings = await this.settingsModel
      .findOneAndUpdate(
        { key: 'default' },
        { $setOnInsert: DEFAULT_SETTINGS },
        { upsert: true, new: true, setDefaultsOnInsert: true },
      )
      .select('-__v -_id')
      .lean<PlatformSettings>()
      .exec();

    if (!settings) {
      throw new Error('Failed to initialize platform settings.');
    }

    const envAdmins = (this.config?.get<string>('ADMIN_CLERK_USER_IDS') || '')
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean);
    const dbAdminCount = await this.users.countDocuments({ role: 'ADMIN' }).exec();
    const allowedAdminsCount = Math.max(envAdmins.length, dbAdminCount);

    const hasClerkSecret = Boolean(this.config?.get<string>('CLERK_SECRET_KEY'));
    const hasCloudinary = Boolean(
      this.config?.get<string>('CLOUDINARY_CLOUD_NAME') &&
        this.config?.get<string>('CLOUDINARY_API_KEY') &&
        this.config?.get<string>('CLOUDINARY_API_SECRET'),
    );
    const dbConnected = this.connection ? this.connection.readyState === 1 : true;

    return {
      success: true,
      settings: {
        immediatePublishing: settings.immediatePublishing,
        strictZeroBrokerage: settings.strictZeroBrokerage,
        privateAttachmentsEnforced: settings.privateAttachmentsEnforced,
        rateLimitEnabled: settings.rateLimitEnabled,
        autoAuditLogging: settings.autoAuditLogging,
        maintenanceMode: settings.maintenanceMode,
        allowedAdminsCount,
        maxPhotosPerListing: settings.maxPhotosPerListing,
        maxInquiryPerDay: settings.maxInquiryPerDay,
        updatedAt: settings.updatedAt ? new Date(settings.updatedAt).toISOString() : new Date().toISOString(),
      },
      systemStatus: {
        database: dbConnected ? 'connected' : 'disconnected',
        apiBackend: 'healthy',
        environment: this.config?.get<string>('NODE_ENV') || process.env.NODE_ENV || 'production',
        clerkAuth: hasClerkSecret ? 'configured' : 'missing',
        mediaStorage: hasCloudinary ? 'configured' : 'missing',
        timestamp: new Date().toISOString(),
      },
    };
  }

  async updateSettings(adminUserId: string, input: UpdatePlatformSettingsDto) {
    const allowedUpdates: Record<string, boolean | number | string> = {};
    if (input.immediatePublishing !== undefined) allowedUpdates.immediatePublishing = input.immediatePublishing;
    if (input.strictZeroBrokerage !== undefined) allowedUpdates.strictZeroBrokerage = input.strictZeroBrokerage;
    if (input.privateAttachmentsEnforced !== undefined) {
      allowedUpdates.privateAttachmentsEnforced = input.privateAttachmentsEnforced;
    }
    if (input.rateLimitEnabled !== undefined) allowedUpdates.rateLimitEnabled = input.rateLimitEnabled;
    if (input.autoAuditLogging !== undefined) allowedUpdates.autoAuditLogging = input.autoAuditLogging;
    if (input.maintenanceMode !== undefined) allowedUpdates.maintenanceMode = input.maintenanceMode;
    if (input.maxPhotosPerListing !== undefined) allowedUpdates.maxPhotosPerListing = input.maxPhotosPerListing;
    if (input.maxInquiryPerDay !== undefined) allowedUpdates.maxInquiryPerDay = input.maxInquiryPerDay;

    if (Object.keys(allowedUpdates).length === 0) {
      throw new BadRequestException('No valid settings fields provided for update.');
    }

    const previous = await this.settingsModel
      .findOne({ key: 'default' })
      .select('-__v -_id')
      .lean()
      .exec();

    const updated = await this.settingsModel
      .findOneAndUpdate(
        { key: 'default' },
        {
          $set: { ...allowedUpdates, updatedBy: adminUserId },
          $setOnInsert: { key: 'default' },
        },
        { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
      )
      .select('-__v -_id')
      .lean()
      .exec();

    await this.audit.recordLog(
      adminUserId,
      'settings_update',
      'settings',
      'default',
      input.reason || 'Updated platform settings',
      {
        previous: previous
          ? Object.fromEntries(Object.keys(allowedUpdates).map((k) => [k, (previous as Record<string, unknown>)[k]]))
          : null,
        next: allowedUpdates,
      },
    );

    return {
      success: true,
      message: 'System settings updated successfully.',
      settings: {
        immediatePublishing: updated?.immediatePublishing ?? DEFAULT_SETTINGS.immediatePublishing,
        strictZeroBrokerage: updated?.strictZeroBrokerage ?? DEFAULT_SETTINGS.strictZeroBrokerage,
        privateAttachmentsEnforced:
          updated?.privateAttachmentsEnforced ?? DEFAULT_SETTINGS.privateAttachmentsEnforced,
        rateLimitEnabled: updated?.rateLimitEnabled ?? DEFAULT_SETTINGS.rateLimitEnabled,
        autoAuditLogging: updated?.autoAuditLogging ?? DEFAULT_SETTINGS.autoAuditLogging,
        maintenanceMode: updated?.maintenanceMode ?? DEFAULT_SETTINGS.maintenanceMode,
        maxPhotosPerListing: updated?.maxPhotosPerListing ?? DEFAULT_SETTINGS.maxPhotosPerListing,
        maxInquiryPerDay: updated?.maxInquiryPerDay ?? DEFAULT_SETTINGS.maxInquiryPerDay,
        updatedAt: updated?.updatedAt ? new Date(updated.updatedAt).toISOString() : new Date().toISOString(),
      },
    };
  }

  private async ensureDefaultPlans() {
    const defaultIds = DEFAULT_PLANS.map((plan) => plan.planId);
    const existingIds = await this.plansModel.distinct('planId', { planId: { $in: defaultIds } }).exec();
    const existingSet = new Set(existingIds);
    const missingPlans = DEFAULT_PLANS.filter((plan) => !existingSet.has(plan.planId));
    if (missingPlans.length === 0) return;

    await Promise.all(
      missingPlans.map((plan) =>
        this.plansModel.updateOne(
          { planId: plan.planId },
          { $setOnInsert: plan },
          { upsert: true },
        ),
      ),
    );
  }

  private serializePlan(plan: AdminPlan) {
    return {
      id: plan.planId,
      name: plan.name,
      tagline: plan.tagline,
      priceAmount: plan.priceAmount,
      billingCycle: plan.billingCycle,
      status: plan.status,
      launchAvailability: plan.launchAvailability,
      entitlements: plan.entitlements,
      features: plan.features,
      sortOrder: plan.sortOrder,
      updatedAt: plan.updatedAt ? new Date(plan.updatedAt).toISOString() : undefined,
    };
  }

  async listPlans() {
    await this.ensureDefaultPlans();
    const items = await this.plansModel
      .find()
      .sort({ sortOrder: 1, planId: 1 })
      .select('-__v')
      .lean()
      .exec();

    return {
      success: true,
      plans: items.map((plan) => this.serializePlan(plan)),
      monetizationPolicy: {
        commissionFee: 0,
        zeroBrokerageGuarantee: true,
        instantAccessForAll: true,
        effectiveDate: '2026-01-01',
      },
    };
  }

  async updatePlan(adminUserId: string, input: UpdatePlanRequestDto) {
    await this.ensureDefaultPlans();
    const planId = input.planId.trim().toLowerCase();
    const plan = await this.plansModel.findOne({ planId }).exec();
    if (!plan) throw new NotFoundException('Plan not found.');

    const updates: PlanUpdatesDto = input.updates || {};
    const changed: Record<string, unknown> = {};
    const previous: Record<string, unknown> = {};

    if (updates.name !== undefined) {
      previous.name = plan.name;
      plan.name = updates.name;
      changed.name = updates.name;
    }
    if (updates.tagline !== undefined) {
      previous.tagline = plan.tagline;
      plan.tagline = updates.tagline;
      changed.tagline = updates.tagline;
    }
    if (updates.status !== undefined) {
      previous.status = plan.status;
      plan.status = updates.status;
      changed.status = updates.status;
    }
    if (updates.launchAvailability !== undefined) {
      previous.launchAvailability = plan.launchAvailability;
      plan.launchAvailability = updates.launchAvailability;
      changed.launchAvailability = updates.launchAvailability;
    }
    if (updates.entitlements !== undefined) {
      previous.entitlements = plan.entitlements;
      plan.entitlements = updates.entitlements;
      changed.entitlements = updates.entitlements;
    }
    if (updates.features !== undefined) {
      previous.features = plan.features;
      plan.features = {
        zeroBrokerage: updates.features.zeroBrokerage ?? plan.features.zeroBrokerage,
        instantMessaging: updates.features.instantMessaging ?? plan.features.instantMessaging,
        visitScheduling: updates.features.visitScheduling ?? plan.features.visitScheduling,
        verifiedBadge: updates.features.verifiedBadge ?? plan.features.verifiedBadge,
        maxActiveListings: updates.features.maxActiveListings ?? plan.features.maxActiveListings,
      };
      changed.features = plan.features;
    }

    if (Object.keys(changed).length === 0) {
      throw new BadRequestException('No valid plan fields provided for update.');
    }

    plan.updatedBy = adminUserId;
    await plan.save();
    this.entitlementsService?.invalidatePlanCache(planId);

    await this.audit.recordLog(
      adminUserId,
      'plan_update',
      'plan',
      planId,
      input.reason || `Updated plan ${planId}`,
      { previous, next: changed },
    );

    const allPlans = await this.plansModel
      .find()
      .sort({ sortOrder: 1, planId: 1 })
      .select('-__v')
      .lean()
      .exec();

    return {
      success: true,
      message: 'Monetization plan updated successfully.',
      plan: this.serializePlan(plan.toObject()),
      plans: allPlans.map((item) => this.serializePlan(item)),
    };
  }

  private escapeRegex(value: string) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}
