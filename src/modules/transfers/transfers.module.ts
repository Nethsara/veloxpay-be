import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bull';
import { TransfersController } from './transfers.controller';
import { TransfersService } from './transfers.service';
import { Transfer } from './entities/transfer.entity';
import { User } from '../users/entities/user.entity';
import { Wallet } from '../wallets/entities/wallet.entity';
import { AuditLog } from '../../common/entities/audit-log.entity';
import { SolanaModule } from '../../providers/solana/solana.module';
import { KycModule } from '../kyc/kyc.module';
import { ComplianceModule } from '../compliance/compliance.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Transfer, User, Wallet, AuditLog]),
    BullModule.registerQueue({
      name: 'transfer-confirmation',
    }),
    SolanaModule,
    KycModule,
    ComplianceModule,
  ],
  controllers: [TransfersController],
  providers: [TransfersService],
  exports: [TransfersService],
})
export class TransfersModule {}

