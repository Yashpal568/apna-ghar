import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../auth/auth.module';
import { UsersModule } from '../users/users.module';
import { EntitlementsModule } from '../entitlements/entitlements.module';
import { PropertyAuthGuard } from '../properties/property-auth.guard';
import { Property, PropertySchema } from '../properties/schemas/property.schema';
import { Conversation, ConversationSchema } from './schemas/conversation.schema';
import { MessageRateLimit, MessageRateLimitSchema } from './schemas/message-rate-limit.schema';
import { Message, MessageSchema } from './schemas/message.schema';
import { PropertyOffer, PropertyOfferSchema } from './schemas/property-offer.schema';
import { UploadedAttachment, UploadedAttachmentSchema } from './schemas/uploaded-attachment.schema';
import { ConversationsController } from './conversations.controller';

@Module({
  imports: [
    AuthModule,
    UsersModule,
    EntitlementsModule,
    MongooseModule.forFeature([
      { name: Conversation.name, schema: ConversationSchema },
      { name: MessageRateLimit.name, schema: MessageRateLimitSchema },
      { name: Message.name, schema: MessageSchema },
      { name: PropertyOffer.name, schema: PropertyOfferSchema },
      { name: Property.name, schema: PropertySchema },
      { name: UploadedAttachment.name, schema: UploadedAttachmentSchema },
    ]),
  ],
  controllers: [ConversationsController],
  providers: [PropertyAuthGuard],
})
export class ConversationsModule {}
