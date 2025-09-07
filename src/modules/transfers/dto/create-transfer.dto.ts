import { IsString, IsNotEmpty, IsNumber, IsPositive, IsOptional, Matches } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateTransferDto {
  @ApiProperty({
    description: 'Recipient Solana address',
    example: '9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM',
  })
  @IsString()
  @IsNotEmpty()
  @Matches(/^[1-9A-HJ-NP-Za-km-z]{32,44}$/, {
    message: 'Invalid Solana address format',
  })
  recipientAddress: string;

  @ApiProperty({
    description: 'Transfer amount in USDC',
    example: 100.50,
  })
  @IsNumber()
  @IsPositive()
  amount: number;

  @ApiPropertyOptional({
    description: 'Transfer reference',
    example: 'TXN-2024-001',
  })
  @IsOptional()
  @IsString()
  reference?: string;

  @ApiPropertyOptional({
    description: 'Transfer memo',
    example: 'Payment for services',
  })
  @IsOptional()
  @IsString()
  memo?: string;
}

