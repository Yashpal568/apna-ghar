import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type PlatformSettingsDocument = HydratedDocument<PlatformSettings>;

@Schema({ timestamps: true, collection: 'platform_settings' })
export class PlatformSettings {
  @Prop({ required: true, unique: true, trim: true, default: 'default' })
  key!: string;

  @Prop({ required: true, default: true })
  immediatePublishing!: boolean;

  @Prop({ required: true, default: true })
  strictZeroBrokerage!: boolean;

  @Prop({ required: true, default: true })
  privateAttachmentsEnforced!: boolean;

  @Prop({ required: true, default: true })
  rateLimitEnabled!: boolean;

  @Prop({ required: true, default: true })
  autoAuditLogging!: boolean;

  @Prop({ required: true, default: false })
  maintenanceMode!: boolean;

  @Prop({ required: true, min: 1, max: 50, default: 15 })
  maxPhotosPerListing!: number;

  @Prop({ required: true, min: 1, max: 500, default: 50 })
  maxInquiryPerDay!: number;

  @Prop({ trim: true, default: '' })
  updatedBy!: string;

  createdAt!: Date;
  updatedAt!: Date;
}

export const PlatformSettingsSchema = SchemaFactory.createForClass(PlatformSettings);
