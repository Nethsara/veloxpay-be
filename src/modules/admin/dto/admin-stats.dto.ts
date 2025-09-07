import { ApiProperty } from '@nestjs/swagger';

export class AdminStatsDto {
  @ApiProperty({ description: 'Total number of users' })
  totalUsers: number;

  @ApiProperty({ description: 'Total number of active users' })
  activeUsers: number;

  @ApiProperty({ description: 'Total number of transfers' })
  totalTransfers: number;

  @ApiProperty({ description: 'Total transfer volume in USDC' })
  totalVolume: number;

  @ApiProperty({ description: 'Total fees collected in USDC' })
  totalFees: number;

  @ApiProperty({ description: 'Number of pending KYC profiles' })
  pendingKyc: number;

  @ApiProperty({ description: 'Number of failed transfers' })
  failedTransfers: number;

  @ApiProperty({ description: 'Daily transfer volume' })
  dailyVolume: number;

  @ApiProperty({ description: 'Daily transfer count' })
  dailyTransfers: number;
}

