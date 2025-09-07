import { IsOptional, IsEnum, IsDateString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { TransferStatus } from '../entities/transfer.entity';
import { PaginationQueryDto } from '@/common/dto/pagination.dto';

export class TransferQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description: 'Filter by transfer status',
    enum: TransferStatus,
    example: TransferStatus.CONFIRMED,
  })
  @IsOptional()
  @IsEnum(TransferStatus)
  status?: TransferStatus;

  @ApiPropertyOptional({
    description: 'Filter by sender user ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsOptional()
  senderUserId?: string;

  @ApiPropertyOptional({
    description: 'Filter by recipient user ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsOptional()
  recipientUserId?: string;

  @ApiPropertyOptional({
    description: 'Start date (ISO string)',
    example: '2024-01-01T00:00:00.000Z',
  })
  @IsOptional()
  @IsDateString()
  from?: string;

  @ApiPropertyOptional({
    description: 'End date (ISO string)',
    example: '2024-12-31T23:59:59.999Z',
  })
  @IsOptional()
  @IsDateString()
  to?: string;
}
