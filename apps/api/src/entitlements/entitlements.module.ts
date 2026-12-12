import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../auth/auth.module';
import { AdminPlan, AdminPlanSchema } from '../admin/schemas/admin-plan.schema';
import { Property, PropertySchema } from '../properties/schemas/property.schema';
import { UserProfile, UserProfileSchema } from '../users/schemas/user-profile.schema';
import { EntitlementsController } from './entitlements.controller';
import { EntitlementsService } from './entitlements.service';

@Module({
  imports: [
    AuthModule,
    MongooseModule.forFeature([
      { name: AdminPlan.name, schema: AdminPlanSchema },
      { name: UserProfile.name, schema: UserProfileSchema },
      { name: Property.name, schema: PropertySchema },
    ]),
  ],
  controllers: [EntitlementsController],
  providers: [EntitlementsService],
  exports: [EntitlementsService],
})
export class EntitlementsModule {}
