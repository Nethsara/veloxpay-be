import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ComplianceService } from './compliance.service';
import { ComplianceEvent } from './entities/compliance-event.entity';
import { Transfer } from '../transfers/entities/transfer.entity';

@Module({
  imports: [TypeOrmModule.forFeature([ComplianceEvent, Transfer])],
  providers: [ComplianceService],
  exports: [ComplianceService],
})
export class ComplianceModule {}

