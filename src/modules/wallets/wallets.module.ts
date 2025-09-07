import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WalletsController } from './wallets.controller';
import { WalletsService } from './wallets.service';
import { Wallet } from './entities/wallet.entity';
import { User } from '../users/entities/user.entity';
import { AuditLog } from '../../common/entities/audit-log.entity';
import { SolanaModule } from '../../providers/solana/solana.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Wallet, User, AuditLog]),
    SolanaModule,
  ],
  controllers: [WalletsController],
  providers: [WalletsService],
  exports: [WalletsService],
})
export class WalletsModule {}

