import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bull';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TransferConfirmationProcessor } from './processors/transfer-confirmation.processor';
import { WebhookProcessor } from './processors/webhook.processor';
import { Transfer } from '../transfers/entities/transfer.entity';
import { TransfersModule } from '../transfers/transfers.module';

@Module({
  imports: [
    BullModule.registerQueue({
      name: 'transfer-confirmation',
    }),
    BullModule.registerQueue({
      name: 'webhook-delivery',
    }),
    TypeOrmModule.forFeature([Transfer]),
    TransfersModule,
  ],
  providers: [TransferConfirmationProcessor, WebhookProcessor],
})
export class JobsModule {}

