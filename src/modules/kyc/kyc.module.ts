import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { KycController } from './kyc.controller';
import { KycService } from './kyc.service';
import { KycProfile } from './entities/kyc-profile.entity';
import { User } from '../users/entities/user.entity';
import { AuditLog } from '../../common/entities/audit-log.entity';

@Module({
  imports: [TypeOrmModule.forFeature([KycProfile, User, AuditLog])],
  controllers: [KycController],
  providers: [KycService],
  exports: [KycService],
})
export class KycModule {}

