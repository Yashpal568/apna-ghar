import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type AdminPlanDocument = HydratedDocument<AdminPlan>;

@Schema({ _id: false })
export class PlanFeatures {
  @Prop({ required: true, default: true })
  zeroBrokerage!: boolean;

  @Prop({ required: true, default: true })
  instantMessaging!: boolean;

  @Prop({ required: true, default: true })
  visitScheduling!: boolean;

  @Prop({ required: true, default: true })
  verifiedBadge!: boolean;

  @Prop({ required: true, min: 1, max: 10000, default: 10 })
  maxActiveListings!: number;
}
export const PlanFeaturesSchema = SchemaFactory.createForClass(PlanFeatures);

@Schema({ timestamps: true, collection: 'admin_plans' })
export class AdminPlan {
  @Prop({ required: true, unique: true, trim: true, lowercase: true, index: true })
  planId!: string;

  @Prop({ required: true, trim: true, maxlength: 100 })
  name!: string;

  @Prop({ required: true, trim: true, maxlength: 200, default: '' })
  tagline!: string;

  @Prop({ required: true, min: 0, default: 0 })
  priceAmount!: number;

  @Prop({ required: true, trim: true, maxlength: 40, default: 'forever' })
  billingCycle!: string;

  @Prop({ required: true, enum: ['active', 'launch_included', 'disabled'], default: 'active', index: true })
  status!: 'active' | 'launch_included' | 'disabled';

  @Prop({ required: true, trim: true, maxlength: 60, default: 'everywhere' })
  launchAvailability!: string;

  @Prop({ type: [String], default: [] })
  entitlements!: string[];

  @Prop({ type: PlanFeaturesSchema, required: true })
  features!: PlanFeatures;

  @Prop({ required: true, min: 0, default: 0 })
  sortOrder!: number;

  @Prop({ trim: true, default: '' })
  updatedBy!: string;

  createdAt!: Date;
  updatedAt!: Date;
}

export const AdminPlanSchema = SchemaFactory.createForClass(AdminPlan);
AdminPlanSchema.index({ sortOrder: 1, planId: 1 });
