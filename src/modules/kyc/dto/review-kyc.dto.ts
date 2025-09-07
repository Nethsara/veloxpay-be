import { IsString, IsOptional, IsEnum } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { KycStatus } from '../entities/kyc-profile.entity';

export class ReviewKycDto {
  @ApiProperty({
    description: 'KYC review decision',
    enum: KycStatus,
    example: KycStatus.APPROVED,
  })
  @IsEnum(KycStatus)
  status: KycStatus;

  @ApiPropertyOptional({
    description: 'Review notes',
    example: 'All documents verified successfully',
  })
  @IsOptional()
  @IsString()
  notes?: string;
}

