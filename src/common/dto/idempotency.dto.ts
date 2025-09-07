import { IsString, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class IdempotencyKeyDto {
  @ApiProperty({
    description: 'Idempotency key to prevent duplicate requests',
    example: 'req_1234567890abcdef',
  })
  @IsString()
  @IsNotEmpty()
  'idempotency-key': string;
}

