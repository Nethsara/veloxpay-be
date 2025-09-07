import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { User } from '../users/entities/user.entity';
import { Transfer } from '../transfers/entities/transfer.entity';
import { KycProfile } from '../kyc/entities/kyc-profile.entity';
import { Wallet } from '../wallets/entities/wallet.entity';
import { AuditLog } from '../../common/entities/audit-log.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, Transfer, KycProfile, Wallet, AuditLog]),
  ],
  controllers: [AdminController],
  providers: [AdminService],
})
export class AdminModule {}

